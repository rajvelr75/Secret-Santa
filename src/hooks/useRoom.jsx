import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { nanoid } from "nanoid";

import { pushToast } from "../components/Notifications.jsx";
import { db } from "../lib/firebaseClient";
import { useAuth } from "./useAuth.jsx";
import { useEncryption } from "./useEncryption.jsx";

const RoomContext = createContext(null);

export const useRoom = () => {
  const ctx = useContext(RoomContext);
  if (!ctx) throw new Error("useRoom must be used inside RoomProvider");
  return ctx;
};

const derange = (members) => {
  const ids = members.map((p) => p.uid ?? p.id);
  for (let attempt = 0; attempt < 500; attempt += 1) {
    const receivers = [...ids];
    for (let i = receivers.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [receivers[i], receivers[j]] = [receivers[j], receivers[i]];
    }
    const valid = ids.every((id, index) => id !== receivers[index]);
    if (valid) {
      return ids.map((giver, index) => ({ giver, receiver: receivers[index] }));
    }
  }
  throw new Error("Unable to generate a valid draw. Add or remove one participant and retry.");
};

export function RoomProvider({ children }) {
  const { user, profile, publicKey } = useAuth();
  const encryption = useEncryption();

  const [myRooms, setMyRooms] = useState([]);
  const [activeRoomId, setActiveRoomId] = useState(null);
  const [activeRoom, setActiveRoom] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [assignment, setAssignment] = useState(null);
  const [dares, setDares] = useState([]);
  const [loadingRoom, setLoadingRoom] = useState(false);
  const encryptionRef = useRef(encryption);
  const userId = user?.uid ?? null;

  useEffect(() => {
    encryptionRef.current = encryption;
  }, [encryption]);

  useEffect(() => {
    if (!userId) {
      return undefined;
    }

    const roomsRef = query(collection(db, "rooms"), where("memberIds", "array-contains", userId));
    const unsubscribe = onSnapshot(roomsRef, (snapshot) => {
      // Filter out deleted rooms
      const roomList = snapshot.docs
        .map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }))
        .filter((room) => !room.deleted);
      setMyRooms(roomList);
    });
    return unsubscribe;
  }, [userId]);

  useEffect(() => {
    if (!activeRoomId || !userId) {
      return undefined;
    }

    const roomRef = doc(db, "rooms", activeRoomId);

    const unsubscribeRoom = onSnapshot(
      roomRef,
      async (snapshot) => {
        if (!snapshot.exists() || snapshot.data()?.deleted) {
          setActiveRoom(null);
          setLoadingRoom(false);
          return;
        }
        const data = snapshot.data();

        // Cache room key if available (for encrypting assignments and dares)
        const currentEncryption = encryptionRef.current;
        if (data.roomKey && !currentEncryption.roomKeys[activeRoomId]) {
          currentEncryption.cacheRoomKey(activeRoomId, data.roomKey);
        }

        setActiveRoom({ id: snapshot.id, ...data });
        setLoadingRoom(false);
      },
      (error) => {
        console.error("Failed to subscribe to room:", error);
        setActiveRoom(null);
        setLoadingRoom(false);
      }
    );

    const unsubscribeParticipants = onSnapshot(collection(roomRef, "participants"), async (snapshot) => {
      // Participants are stored in plaintext - no decryption needed
      // Filter out removed/deleted participants and ensure normalized data structure
      const rows = snapshot.docs
        .map((docSnap) => {
          const data = docSnap.data();
          const displayName = data.displayName?.trim() || data.name?.trim() || null;
          const uid = data.uid || docSnap.id;

          return {
            ...data,
            id: docSnap.id,
            uid: uid,
            displayName: displayName,
            email: data.email?.trim() || null,
            wishlist: Array.isArray(data.wishlist) ? data.wishlist : (data.wishlist ? [data.wishlist] : []),
            publicKey: data.publicKey || null,
            isHost: data.isHost === true,
            status: data.status || "ready",
            joinedAt: data.joinedAt || null,
          };
        })
        .filter((p) => p.status !== "removed" && !p.deleted);

      setParticipants(rows);
    });

    const assignmentRef = doc(roomRef, "assignments", userId);
    const unsubscribeAssignment = onSnapshot(assignmentRef, async (snap) => {
      if (!snap.exists()) {
        setAssignment(null);
        return;
      }
      try {
        const data = snap.data();

        // Check if assignment was removed
        if (data.removed || data.deleted) {
          setAssignment(null);
          return;
        }

        // NEW: Support non-encrypted assignments (simple structure)
        if (data.receiverId) {
          // Fetch receiver's participant data
          const receiverRef = doc(roomRef, "participants", data.receiverId);
          const receiverSnap = await getDoc(receiverRef);

          if (!receiverSnap.exists()) {
            console.warn("Receiver participant data not found for:", data.receiverId);
            setAssignment({
              partnerId: data.receiverId,
              partnerName: "Unknown",
              partnerWishlist: [],
              partnerEmail: "",
            });
            return;
          }

          const receiverData = receiverSnap.data();
          const assignmentInfo = {
            partnerId: data.receiverId,
            partnerName: receiverData.displayName || receiverData.name || "Unknown",
            partnerWishlist: Array.isArray(receiverData.wishlist) ? receiverData.wishlist : [],
            partnerEmail: receiverData.email || "",
          };

          setAssignment(assignmentInfo);
          return;
        }

        // OLD: Support encrypted assignments (for backward compatibility)
        if (data.sealedPartner) {
          const currentEncryption = encryptionRef.current;
          if (!currentEncryption.privateKey || !currentEncryption.publicKey) {
            console.warn("Cannot decrypt assignment - keys not unlocked");
            setAssignment(null);
            return;
          }

          const decrypted = await currentEncryption.decryptSealedMessage(data.sealedPartner);
          const parsed = JSON.parse(decrypted);

          // Validate assignment data
          if (!parsed.partnerName) {
            console.warn("Assignment missing partnerName", parsed);
          }

          setAssignment(parsed);
          return;
        }

        // No valid assignment format found
        console.warn("Assignment exists but has no valid format (no receiverId or sealedPartner)", data);
        setAssignment(null);

      } catch (error) {
        console.error("Assignment processing failed", error);
        console.error("Error details:", {
          message: error.message,
          stack: error.stack,
        });
        setAssignment(null);
      }
    });

    // Listen to dares sent to current user
    const daresRef = query(
      collection(roomRef, "dares"),
      where("toUserId", "==", userId)
    );
    const unsubscribeDares = onSnapshot(daresRef, (snapshot) => {
      const daresData = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      })).sort((a, b) => {
        // Sort by sentAt timestamp, newest first
        const aTime = a.sentAt?.toMillis?.() || 0;
        const bTime = b.sentAt?.toMillis?.() || 0;
        return bTime - aTime;
      });
      setDares(daresData);
    });

    return () => {
      unsubscribeRoom();
      unsubscribeParticipants();
      unsubscribeAssignment();
      unsubscribeDares();
    };
  }, [activeRoomId, userId, encryption.privateKey, encryption.publicKey]);

  const selectActiveRoomId = useCallback(
    (nextRoomId) => {
      if (nextRoomId && nextRoomId !== activeRoomId) {
        setLoadingRoom(true);
      }
      setActiveRoomId(nextRoomId);
    },
    [activeRoomId]
  );

  const scopedMyRooms = useMemo(() => (userId ? myRooms : []), [userId, myRooms]);
  const isRoomActive = Boolean(activeRoomId && userId);
  const scopedActiveRoom = isRoomActive ? activeRoom : null;
  const scopedParticipants = useMemo(
    () => (isRoomActive ? participants : []),
    [isRoomActive, participants]
  );
  const scopedAssignment = isRoomActive ? assignment : null;
  const enrichedAssignment = useMemo(() => {
    if (!scopedAssignment) return null;
    const livePartner = scopedAssignment.partnerId
      ? scopedParticipants.find(
          (p) => (p.uid || p.id) === scopedAssignment.partnerId
        )
      : null;
    if (!livePartner) return scopedAssignment;
    return {
      ...scopedAssignment,
      partnerName: livePartner.displayName || scopedAssignment.partnerName,
      partnerWishlist: Array.isArray(livePartner.wishlist)
        ? livePartner.wishlist
        : scopedAssignment.partnerWishlist,
    };
  }, [scopedAssignment, scopedParticipants]);
  const scopedDares = useMemo(() => (isRoomActive ? dares : []), [isRoomActive, dares]);
  const scopedLoadingRoom = isRoomActive ? loadingRoom : false;

  const actions = useMemo(() => {

  const createRoom = async ({ groupName, hostMode, countdown, autoStart, wishlist }) => {
    if (!user) throw new Error("Please sign in to create a room");

    // Encryption keys are optional now since we use non-encrypted assignments
    // We'll still create a room key if encryption is available for backward compatibility
    if (!publicKey) {
      console.warn("Creating room without encryption keys - using simplified assignment system");
    }
    const roomId = nanoid(16);
    const roomRef = doc(db, "rooms", roomId);

    // Only create room key if encryption is available
    const roomKey = publicKey ? await encryption.createRoomKey() : null;

    // Cache the key for encrypting assignments and dares only (if available)
    if (roomKey) {
      encryption.cacheRoomKey(roomId, roomKey);
    }

    await setDoc(roomRef, {
      roomCode: nanoid(8).toUpperCase(),
      hostUid: user.uid,
      hostDisplayName: profile?.displayName || user.displayName || user.email?.split("@")[0] || "Host",
      groupName, // Store in plaintext
      createdAt: serverTimestamp(),
      memberIds: [user.uid],
      autoStart,
      countdown,
      hostMode,
      roomKey, // Store room key for host (encrypted assignments will use this)
      drawState: { started: false, completedAt: null },
    });

    if (hostMode !== "organizer") {
      const participantRef = doc(collection(roomRef, "participants"), user.uid);
      // Ensure displayName is not empty
      const hostDisplayName = profile?.displayName?.trim() || user.displayName || user.email?.split("@")[0] || "Host";
      await setDoc(participantRef, {
        uid: user.uid,
        publicKey,
        displayName: hostDisplayName, // Plaintext - ensure it's not empty
        email: profile?.email?.trim() || user.email || "", // Plaintext
        wishlist: Array.isArray(wishlist) ? wishlist : [], // Plaintext - ensure it's an array
        joinedAt: serverTimestamp(),
        isHost: true,
        status: "ready",
      });
    }

    pushToast({ tone: "success", title: "Room created", message: "Share the room code." });
    setActiveRoomId(roomId);
    return roomId;
  };

  const joinRoom = async ({ roomCode, wishlist, displayName, email, participantPublicKey }) => {
    if (!user || !participantPublicKey) throw new Error("Unlock your account before joining");
    const roomsRef = query(collection(db, "rooms"), where("roomCode", "==", roomCode.toUpperCase()));
    const snapshot = await getDocs(roomsRef);
    if (snapshot.empty) throw new Error("Room not found");
    const roomDoc = snapshot.docs[0];
    const roomId = roomDoc.id;
    const data = roomDoc.data();
    if (data.deleted) throw new Error("Room not found");

    // Get room key for encrypting assignments (stored in room doc)
    if (data.roomKey) {
      encryption.cacheRoomKey(roomId, data.roomKey);
    }

    const participantRef = doc(collection(db, "rooms", roomId, "participants"), user.uid);

    // Ensure displayName is not empty - use fallbacks
    const finalDisplayName = (displayName && displayName.trim()) || user.displayName || user.email?.split("@")[0] || "Participant";
    const finalEmail = (email && email.trim()) || user.email || "";

    // Store participant data in plaintext (no encryption needed for profiles)
    await setDoc(participantRef, {
      uid: user.uid,
      publicKey: participantPublicKey,
      displayName: finalDisplayName, // Plaintext - ensure it's not empty
      email: finalEmail, // Plaintext
      wishlist: Array.isArray(wishlist) ? wishlist : [], // Plaintext - ensure it's an array
      joinedAt: serverTimestamp(),
      status: "ready",
    });

    await updateDoc(doc(db, "rooms", roomId), {
      memberIds: Array.from(new Set([...(data.memberIds ?? []), user.uid])),
    });

    setActiveRoomId(roomId);
    return roomId;
  };

  const distributeRoomKeyToParticipant = async (roomId, participantUid, participantPublicKey) => {
    if (!user || activeRoom?.hostUid !== user.uid) throw new Error("Only host can distribute keys");
    const roomKey = encryption.roomKeys[roomId];
    if (!roomKey) throw new Error("Room key not available");

    const sealedRoomKey = await encryption.encryptForParticipant(participantPublicKey, { roomKey });
    await updateDoc(doc(db, "rooms", roomId), {
      [`roomKeySeals.${participantUid}`]: sealedRoomKey,
    });
    pushToast({ tone: "success", title: "Room key delivered", message: "Participant can now decrypt assignments." });
  };

  const sendDare = async (roomId, toUserId, message) => {
    if (!user) throw new Error("Please sign in to send a dare");
    if (!toUserId || !message?.trim()) throw new Error("Invalid dare data");

    const roomRef = doc(db, "rooms", roomId);
    const dareRef = doc(collection(roomRef, "dares"));

    await setDoc(dareRef, {
      toUserId,
      message: message.trim(),
      sentAt: serverTimestamp(),
      roomId,
    });
  };

  const updateWishlist = async (roomId, wishlist) => {
    if (!user) return;
    const participantRef = doc(db, "rooms", roomId, "participants", user.uid);
    await updateDoc(participantRef, {
      wishlist: Array.isArray(wishlist) ? wishlist : [], // Plaintext
      updatedAt: serverTimestamp(),
    });
    pushToast({ tone: "success", title: "Wishlist saved" });
  };

  const startDraw = async (roomId) => {
    const roomRef = doc(db, "rooms", roomId);
    const roomData = (await getDoc(roomRef)).data();

    // Get all participants who are ready and playing (not organizer-only)
    // If hostMode is "organizer", exclude host. Otherwise, include all ready participants
    const currentParticipants = participants.filter((p) => {
      if (p.status !== "ready") return false;
      // If host is organizer-only, exclude them
      if (roomData.hostMode === "organizer" && p.isHost) return false;
      return true;
    });

    if (currentParticipants.length < 2) {
      throw new Error("Need at least two ready participants.");
    }

    // Ensure all participants have public keys
    const participantsWithKeys = currentParticipants.filter((p) => p.publicKey);
    if (participantsWithKeys.length !== currentParticipants.length) {
      throw new Error("Some participants are missing encryption keys. Please ask them to unlock their account.");
    }

    // Generate random derangement (each person gets a random partner, no one gets themselves)
    const pairs = derange(participantsWithKeys);

    // Create all assignments first
    const assignmentPromises = [];
    for (const pair of pairs) {
      const giver = participantsWithKeys.find((p) => (p.uid ?? p.id) === pair.giver);
      const receiver = participantsWithKeys.find((p) => (p.uid ?? p.id) === pair.receiver);
      if (!giver || !receiver || !giver.publicKey) {
        console.warn("Skipping pair - missing giver, receiver, or publicKey", {
          giver: giver?.displayName,
          receiver: receiver?.displayName,
          giverUid: giver?.uid,
          receiverUid: receiver?.uid,
        });
        continue;
      }

      // Encrypt assignment with giver's public key (only assignments are encrypted)
      const assignmentData = {
        partnerId: receiver.uid ?? receiver.id,
        partnerName: receiver.displayName || "Unknown",
        partnerWishlist: Array.isArray(receiver.wishlist) ? receiver.wishlist : [],
        partnerEmail: receiver.email || "",
      };

      try {
        const sealedPartner = await encryption.encryptForParticipant(giver.publicKey, assignmentData);
        const assignmentRef = doc(roomRef, "assignments", giver.uid ?? giver.id);
        assignmentPromises.push(
          setDoc(assignmentRef, {
            sealedPartner,
            createdAt: serverTimestamp(),
            deleted: false, // Ensure it's not marked as deleted
          })
        );
      } catch (error) {
        console.error(`❌ Failed to create assignment for ${giver.displayName || giver.uid}:`, error);
        throw new Error(`Failed to create assignment for ${giver.displayName}: ${error.message}`);
      }
    }

    // Wait for all assignments to be created
    await Promise.all(assignmentPromises);

    // Then update draw state
    await updateDoc(roomRef, {
      "drawState.started": true,
      "drawState.completedAt": serverTimestamp(),
    });

    pushToast({ tone: "success", title: "Draw complete", message: "Assignments encrypted and distributed." });
  };

  const redraw = async (roomId) => {
    if (!user) throw new Error("Not authenticated");
    const roomRef = doc(db, "rooms", roomId);
    const roomSnap = await getDoc(roomRef);
    if (!roomSnap.exists()) throw new Error("Room not found");
    const roomData = roomSnap.data();

    // Only host can redraw
    if (roomData.hostUid !== user.uid) {
      throw new Error("Only the host can redraw");
    }

    // Delete all existing assignments first
    const assignmentsRef = collection(db, "rooms", roomId, "assignments");
    const assignmentsSnap = await getDocs(assignmentsRef);
    const deletePromises = assignmentsSnap.docs.map((docSnap) => {
      return updateDoc(doc(assignmentsRef, docSnap.id), {
        deleted: true,
        deletedAt: serverTimestamp(),
      });
    });
    await Promise.all(deletePromises);

    // Reset draw state
    await updateDoc(roomRef, {
      "drawState.started": false,
      "drawState.completedAt": null,
    });

    // Start new draw
    await startDraw(roomId);

    pushToast({ tone: "success", title: "Redraw complete", message: "New assignments have been generated." });
  };

  const removeParticipant = async (roomId, participantUid) => {
    if (!user) throw new Error("Not authenticated");
    const roomRef = doc(db, "rooms", roomId);
    const roomSnap = await getDoc(roomRef);
    if (!roomSnap.exists()) throw new Error("Room not found");
    const roomData = roomSnap.data();

    // Only host can remove participants
    if (roomData.hostUid !== user.uid) {
      throw new Error("Only the host can remove participants");
    }

    // Cannot remove the host
    if (participantUid === roomData.hostUid) {
      throw new Error("Cannot remove the host");
    }

    // Remove participant document
    const participantRef = doc(db, "rooms", roomId, "participants", participantUid);
    await updateDoc(participantRef, {
      status: "removed",
      removedAt: serverTimestamp(),
    });

    // Remove from memberIds so room doesn't show for them
    const updatedMemberIds = (roomData.memberIds || []).filter((id) => id !== participantUid);
    await updateDoc(roomRef, {
      memberIds: updatedMemberIds,
    });

    // Delete assignment if exists
    const assignmentRef = doc(db, "rooms", roomId, "assignments", participantUid);
    const assignmentSnap = await getDoc(assignmentRef);
    if (assignmentSnap.exists()) {
      await updateDoc(assignmentRef, {
        removed: true,
        removedAt: serverTimestamp(),
      });
    }

    pushToast({ tone: "success", title: "Participant removed", message: "They will no longer see this room." });
  };

  const deleteRoom = async (roomId) => {
    if (!user) throw new Error("Not authenticated");
    const roomRef = doc(db, "rooms", roomId);
    const roomSnap = await getDoc(roomRef);
    if (!roomSnap.exists()) throw new Error("Room not found");
    const roomData = roomSnap.data();

    // Only host can delete the room
    if (roomData.hostUid !== user.uid) {
      throw new Error("Only the host can delete the room");
    }

    // Delete all subcollections and documents
    const batch = [];

    // Delete all participants
    const participantsRef = collection(db, "rooms", roomId, "participants");
    const participantsSnap = await getDocs(participantsRef);
    participantsSnap.docs.forEach((docSnap) => {
      batch.push(updateDoc(doc(participantsRef, docSnap.id), { deleted: true, deletedAt: serverTimestamp() }));
    });

    // Delete all assignments
    const assignmentsRef = collection(db, "rooms", roomId, "assignments");
    const assignmentsSnap = await getDocs(assignmentsRef);
    assignmentsSnap.docs.forEach((docSnap) => {
      batch.push(updateDoc(doc(assignmentsRef, docSnap.id), { deleted: true, deletedAt: serverTimestamp() }));
    });

    // Mark room as deleted
    batch.push(updateDoc(roomRef, {
      deleted: true,
      deletedAt: serverTimestamp(),
    }));

    await Promise.all(batch);

    // Remove from active room if it's the current one
    if (activeRoomId === roomId) {
      setActiveRoomId(null);
    }

    pushToast({ tone: "success", title: "Room deleted", message: "The room has been permanently deleted." });
  };

  return {
    setActiveRoomId: selectActiveRoomId,
    createRoom,
    joinRoom,
    updateWishlist,
    startDraw,
    redraw,
    distributeRoomKeyToParticipant,
    sendDare,
    removeParticipant,
    deleteRoom,
  };
  }, [user, profile, publicKey, encryption, activeRoom, participants, activeRoomId, selectActiveRoomId]);

  const value = useMemo(
    () => ({
      myRooms: scopedMyRooms,
      activeRoomId,
      activeRoom: scopedActiveRoom,
      participants: scopedParticipants,
      assignment: enrichedAssignment,
      dares: scopedDares,
      loadingRoom: scopedLoadingRoom,
      actions,
    }),
    [
      scopedMyRooms,
      activeRoomId,
      scopedActiveRoom,
      scopedParticipants,
      enrichedAssignment,
      scopedDares,
      scopedLoadingRoom,
      actions,
    ]
  );

  return <RoomContext.Provider value={value}>{children}</RoomContext.Provider>;
}