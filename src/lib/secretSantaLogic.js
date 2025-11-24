/**
 * Secret Santa Draw Logic & Dashboard Functions
 * 
 * Standalone JavaScript Firebase functions for:
 * 1. Performing Secret Santa draw (startSecretSantaDraw)
 * 2. Listening to user assignments in dashboard (listenToUserAssignment)
 * 
 * Requirements:
 * - Firebase Modular SDK (v9+)
 * - Firestore structure as specified
 * - No self-assignments
 * - No 2-person mutual assignments
 */

import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  onSnapshot,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./firebaseClient";

/**
 * Shuffles an array using Fisher-Yates algorithm
 * @param {Array} array - Array to shuffle
 * @returns {Array} - Shuffled array
 */
function shuffleArray(array) {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Checks if assignment list contains any 2-person mutual pairs
 * (A→B and B→A is invalid)
 * 
 * @param {Array} assignments - Array of {giverId, receiverId}
 * @returns {boolean} - True if mutual pair exists, false otherwise
 */
function hasMutualPairs(assignments) {
  for (let i = 0; i < assignments.length; i++) {
    const pair1 = assignments[i];
    for (let j = i + 1; j < assignments.length; j++) {
      const pair2 = assignments[j];
      // Check if A→B and B→A
      if (pair1.giverId === pair2.receiverId && pair1.receiverId === pair2.giverId) {
        console.log(`Found mutual pair: ${pair1.giverId} ↔ ${pair2.giverId}`);
        return true;
      }
    }
  }
  return false;
}

/**
 * Generates a valid Secret Santa assignment
 * 
 * Rules:
 * 1. No one gets themselves
 * 2. No 2-person mutual assignment (A→B & B→A)
 * 
 * @param {Array} participantIds - Array of participant UIDs
 * @param {number} maxAttempts - Maximum shuffle attempts (default: 500)
 * @returns {Array} - Array of {giverId, receiverId} assignments
 * @throws {Error} - If unable to generate valid assignment
 */
function generateValidAssignments(participantIds, maxAttempts = 500) {
  if (participantIds.length < 2) {
    throw new Error("Need at least 2 participants for Secret Santa");
  }

  console.log(`Generating assignments for ${participantIds.length} participants...`);

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    // Shuffle the receivers
    const receivers = shuffleArray(participantIds);

    // Create assignments
    const assignments = participantIds.map((giverId, index) => ({
      giverId,
      receiverId: receivers[index],
    }));

    // Check if anyone got themselves
    const hasSelfAssignment = assignments.some(
      (pair) => pair.giverId === pair.receiverId
    );

    if (hasSelfAssignment) {
      console.log(`Attempt ${attempt}: Self-assignment found, retrying...`);
      continue;
    }

    // Check for 2-person mutual pairs
    if (hasMutualPairs(assignments)) {
      console.log(`Attempt ${attempt}: Mutual pair found, retrying...`);
      continue;
    }

    // Valid assignment found!
    console.log(`✅ Valid assignment generated on attempt ${attempt}`);
    return assignments;
  }

  throw new Error(
    `Unable to generate valid Secret Santa assignment after ${maxAttempts} attempts. ` +
    `This can happen with small groups. Try adding or removing one participant.`
  );
}

/**
 * Starts the Secret Santa draw for a room
 * 
 * This function:
 * 1. Fetches all participants from rooms/{roomId}/participants
 * 2. Performs Secret Santa pairing with valid shuffle
 * 3. Saves assignments to rooms/{roomId}/assignments/{giverId}
 * 4. Sets assignmentDone = true in rooms/{roomId}
 * 5. Returns the assignment list
 * 
 * @param {string} roomId - The room ID
 * @returns {Promise<Array>} - Array of assignments [{giverId, receiverId}]
 * @throws {Error} - If room not found, insufficient participants, or Firestore errors
 * 
 * @example
 * const assignments = await startSecretSantaDraw("room123");
 * console.log("Assignments:", assignments);
 */
export async function startSecretSantaDraw(roomId) {
  try {
    console.log(`\n🎅 Starting Secret Santa draw for room: ${roomId}`);

    // Step 1: Fetch all participants
    console.log("📋 Fetching participants...");
    const participantsRef = collection(db, "rooms", roomId, "participants");
    const participantsSnapshot = await getDocs(participantsRef);

    if (participantsSnapshot.empty) {
      throw new Error("No participants found in this room");
    }

    // Extract participant data
    const participants = participantsSnapshot.docs.map((doc) => ({
      uid: doc.id,
      name: doc.data().name || doc.data().displayName || "Unknown",
      email: doc.data().email || "",
      ...doc.data(),
    }));

    console.log(`Found ${participants.length} participants:`,
      participants.map(p => p.name).join(", ")
    );

    // Validate minimum participants
    if (participants.length < 2) {
      throw new Error("Need at least 2 participants to start the draw");
    }

    // Step 2: Generate valid assignments
    console.log("🎲 Generating assignments...");
    const participantIds = participants.map((p) => p.uid);
    const assignments = generateValidAssignments(participantIds);

    // Step 3: Save assignments to Firestore
    console.log("💾 Saving assignments to Firestore...");
    const assignmentPromises = assignments.map(async ({ giverId, receiverId }) => {
      const assignmentRef = doc(db, "rooms", roomId, "assignments", giverId);
      await setDoc(assignmentRef, {
        giverId,
        receiverId,
        createdAt: serverTimestamp(),
      });
    });

    await Promise.all(assignmentPromises);

    // Step 4: Update room state
    console.log("📝 Updating room state...");
    const roomRef = doc(db, "rooms", roomId);
    await updateDoc(roomRef, {
      'drawState.started': true,
      'drawState.completedAt': serverTimestamp(),
      assignmentDone: true,
    });

    console.log("✅ Secret Santa draw completed successfully!");
    return assignments;

  } catch (error) {
    console.error("❌ Error during Secret Santa draw:", error);
    throw new Error(`Secret Santa draw failed: ${error.message}`);
  }
}

/**
 * Listens to the current user's assignment
 * 
 * 1. Gets the current user's UID
 * 2. Listens to rooms/{roomId}/assignments/{currentUserId}
 * 3. Fetches receiverId
 * 4. Fetches receiver's participant data
 * 5. Calls onUpdate with assignment info
 * 
 * @param {string} roomId - The room ID
 * @param {string} currentUserId - The current authenticated user's UID
 * @param {Function} onUpdate - Callback function called with assignment data
 * Receives: { receiverId, receiverName, receiverEmail } or null if no assignment
 * @returns {Function} - Unsubscribe function to stop listening
 * 
 * @example
 * const unsubscribe = listenToUserAssignment("room123", "user456", (assignment) => {
 *   if (assignment) {
 *     console.log("You got:", assignment.receiverName);
 *     // Update your UI here
 *     document.getElementById("assignedPerson").textContent = 
 *       `You got: ${assignment.receiverName}`;
 *   } else {
 *     console.log("No assignment yet");
 *   }
 * });
 * 
 * // Later, to stop listening:
 * // unsubscribe();
 */
export function listenToUserAssignment(roomId, currentUserId, onUpdate) {
  console.log(`\n👂 Starting realtime listener for user ${currentUserId} in room ${roomId}`);

  // Listen to the user's assignment document
  const assignmentRef = doc(db, "rooms", roomId, "assignments", currentUserId);

  const unsubscribe = onSnapshot(
    assignmentRef,
    async (assignmentSnapshot) => {
      try {
        // Check if assignment exists
        if (!assignmentSnapshot.exists()) {
          console.log("📭 No assignment found yet");
          onUpdate(null);
          return;
        }

        const assignmentData = assignmentSnapshot.data();
        const receiverId = assignmentData.receiverId;

        if (!receiverId) {
          console.warn("⚠️ Assignment exists but no receiverId found");
          onUpdate(null);
          return;
        }

        console.log(`📬 Assignment found! Fetching receiver data for: ${receiverId}`);

        // Fetch receiver's participant data
        const receiverRef = doc(db, "rooms", roomId, "participants", receiverId);
        const receiverSnapshot = await getDoc(receiverRef);

        if (!receiverSnapshot.exists()) {
          console.warn(`⚠️ Receiver participant data not found for: ${receiverId}`);
          onUpdate({
            receiverId,
            receiverName: "Unknown",
            receiverEmail: "",
          });
          return;
        }

        const receiverData = receiverSnapshot.data();

        // Prepare assignment info
        const assignmentInfo = {
          receiverId,
          receiverName: receiverData.name || receiverData.displayName || "Unknown",
          receiverEmail: receiverData.email || "",
          partnerWishlist: receiverData.wishlist || [],
        };

        console.log(`✅ Assignment loaded: You got ${assignmentInfo.receiverName}`);

        // Call the update callback
        onUpdate(assignmentInfo);

      } catch (error) {
        console.error("❌ Error processing assignment update:", error);
        onUpdate(null);
      }
    },
    (error) => {
      console.error("❌ Error listening to assignment:", error);
      onUpdate(null);
    }
  );

  // Return the unsubscribe function
  return unsubscribe;
}

/**
 * Helper function to check if a room's draw has been completed
 * 
 * @param {string} roomId - The room ID
 * @returns {Promise<boolean>} - True if draw is complete, false otherwise
 * 
 * @example
 * const isComplete = await isDrawComplete("room123");
 * if (isComplete) {
 *   console.log("Draw already completed!");
 * }
 */
export async function isDrawComplete(roomId) {
  try {
    const roomRef = doc(db, "rooms", roomId);
    const roomSnapshot = await getDoc(roomRef);

    if (!roomSnapshot.exists()) {
      throw new Error("Room not found");
    }

    const roomData = roomSnapshot.data();
    return roomData.assignmentDone === true;

  } catch (error) {
    console.error("Error checking draw status:", error);
    return false;
  }
}
