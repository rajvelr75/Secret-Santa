/**
 * Secret Santa Logic - Usage Examples
 * 
 * This file demonstrates how to use the Secret Santa functions
 * in various scenarios (React, vanilla JavaScript, etc.)
 */

import {
    startSecretSantaDraw,
    listenToUserAssignment,
    isDrawComplete
} from "../lib/secretSantaLogic";

// ============================================================================
// EXAMPLE 1: Start the Secret Santa Draw (Host Action)
// ============================================================================

/**
 * Example: Host clicks "Start Draw" button
 */
async function exampleStartDraw() {
    const roomId = "your-room-id-here"; // Get from URL params or state

    try {
        // Show loading state
        console.log("Starting draw...");

        // Perform the draw
        const assignments = await startSecretSantaDraw(roomId);

        // Success!
        console.log("Draw completed!", assignments);
        alert("Secret Santa draw completed! All participants can now see their assignments.");

    } catch (error) {
        // Handle errors
        console.error("Draw failed:", error.message);
        alert(`Failed to start draw: ${error.message}`);
    }
}

// ============================================================================
// EXAMPLE 2: Display Assignment in User Dashboard (Realtime)
// ============================================================================

/**
 * Example: Show assigned person in user's dashboard
 * This sets up a realtime listener that updates the UI automatically
 */
function exampleDashboardListener() {
    const roomId = "your-room-id-here";
    const currentUserId = "current-user-uid"; // Get from Firebase Auth: auth.currentUser.uid

    // Start listening to assignment updates
    const unsubscribe = listenToUserAssignment(roomId, currentUserId, (assignment) => {
        // This callback is called whenever the assignment changes

        if (assignment) {
            // Assignment found! Update UI
            console.log("Your Secret Santa assignment:", assignment);

            // Update your UI (vanilla JS example)
            const assignmentElement = document.getElementById("assigned-person");
            if (assignmentElement) {
                assignmentElement.innerHTML = `
          <h3>🎁 Your Secret Santa Recipient</h3>
          <p><strong>You got: ${assignment.receiverName}</strong></p>
          <p>Email: ${assignment.receiverEmail}</p>
        `;
            }

        } else {
            // No assignment yet
            console.log("No assignment yet. Waiting for draw to complete...");

            const assignmentElement = document.getElementById("assigned-person");
            if (assignmentElement) {
                assignmentElement.innerHTML = `
          <p>⏳ Waiting for the host to start the draw...</p>
        `;
            }
        }
    });

    // IMPORTANT: Unsubscribe when component unmounts or user leaves
    // For vanilla JS: call unsubscribe() when leaving the page
    // For React: return unsubscribe from useEffect

    return unsubscribe;
}

// ============================================================================
// EXAMPLE 3: React Component Integration
// ============================================================================

/**
 * Example React component for user dashboard
 */
function ReactDashboardExample() {
    // This is pseudocode showing React integration

    /*
    import { useEffect, useState } from "react";
    import { useAuth } from "../hooks/useAuth"; // Your auth hook
    import { listenToUserAssignment } from "../lib/secretSantaLogic";
    
    export function UserDashboard({ roomId }) {
      const { user } = useAuth(); // Get current user
      const [assignment, setAssignment] = useState(null);
      const [loading, setLoading] = useState(true);
      
      useEffect(() => {
        if (!user || !roomId) return;
        
        setLoading(true);
        
        // Start listening
        const unsubscribe = listenToUserAssignment(
          roomId, 
          user.uid, 
          (assignmentData) => {
            setAssignment(assignmentData);
            setLoading(false);
          }
        );
        
        // Cleanup: unsubscribe when component unmounts
        return () => unsubscribe();
        
      }, [roomId, user]);
      
      if (loading) {
        return <div>Loading assignment...</div>;
      }
      
      if (!assignment) {
        return (
          <div className="waiting-card">
            <p>⏳ Waiting for the draw to start...</p>
          </div>
        );
      }
      
      return (
        <div className="assignment-card">
          <h2>🎁 Your Secret Santa Assignment</h2>
          <div className="recipient-info">
            <p><strong>You got: {assignment.receiverName}</strong></p>
            {assignment.receiverEmail && (
              <p>Email: {assignment.receiverEmail}</p>
            )}
          </div>
        </div>
      );
    }
    */
}

// ============================================================================
// EXAMPLE 4: Check if Draw is Complete Before Starting
// ============================================================================

/**
 * Example: Check draw status before allowing host to start
 */
async function exampleCheckDrawStatus() {
    const roomId = "your-room-id-here";

    try {
        const isComplete = await isDrawComplete(roomId);

        if (isComplete) {
            console.log("Draw already completed!");
            alert("The draw has already been completed for this room.");
            return;
        }

        // Proceed with starting the draw
        await startSecretSantaDraw(roomId);

    } catch (error) {
        console.error("Error:", error.message);
    }
}

// ============================================================================
// EXAMPLE 5: Vanilla JavaScript HTML Integration
// ============================================================================

/**
 * Example HTML page structure
 */
const htmlExample = `
<!DOCTYPE html>
<html>
<head>
  <title>Secret Santa Dashboard</title>
  <style>
    .assignment-card {
      padding: 20px;
      border: 2px solid #8b5cf6;
      border-radius: 12px;
      background: linear-gradient(to bottom right, #1e1b4b, #312e81);
      color: white;
      max-width: 500px;
      margin: 20px auto;
    }
    .waiting-card {
      padding: 20px;
      border: 2px solid #f59e0b;
      border-radius: 12px;
      background: #451a03;
      color: #fbbf24;
      max-width: 500px;
      margin: 20px auto;
    }
  </style>
</head>
<body>
  <div id="app">
    <h1>Secret Santa Dashboard</h1>
    
    <!-- This div will be populated by the listener -->
    <div id="assigned-person"></div>
    
    <!-- Host button (only show for host) -->
    <button id="start-draw-btn" onclick="startDraw()">
      Start Secret Santa Draw
    </button>
  </div>
  
  <script type="module">
    import { auth } from './firebase-config.js';
    import { listenToUserAssignment, startSecretSantaDraw } from './lib/secretSantaLogic.js';
    
    const roomId = 'YOUR_ROOM_ID'; // Get from URL or app state
    
    // Wait for auth to load
    auth.onAuthStateChanged((user) => {
      if (user) {
        // User is logged in, start listening to their assignment
        listenToUserAssignment(roomId, user.uid, (assignment) => {
          const div = document.getElementById('assigned-person');
          
          if (assignment) {
            div.innerHTML = \`
              <div class="assignment-card">
                <h2>🎁 Your Assignment</h2>
                <p><strong>You got: \${assignment.receiverName}</strong></p>
              </div>
            \`;
          } else {
            div.innerHTML = \`
              <div class="waiting-card">
                <p>⏳ Waiting for draw...</p>
              </div>
            \`;
          }
        });
      }
    });
    
    // Make function available globally for onclick
    window.startDraw = async function() {
      try {
        await startSecretSantaDraw(roomId);
        alert('Draw completed!');
      } catch (error) {
        alert('Error: ' + error.message);
      }
    };
  </script>
</body>
</html>
`;

// ============================================================================
// EXAMPLE 6: Error Handling Best Practices
// ============================================================================

/**
 * Example: Comprehensive error handling
 */
async function exampleErrorHandling() {
    const roomId = "your-room-id-here";

    try {
        // Validate room ID
        if (!roomId || roomId.trim() === "") {
            throw new Error("Room ID is required");
        }

        // Check if draw already complete
        const isComplete = await isDrawComplete(roomId);
        if (isComplete) {
            // Handle already completed case
            console.log("Draw already done");
            return { success: false, reason: "already_complete" };
        }

        // Start the draw
        const assignments = await startSecretSantaDraw(roomId);

        // Success
        return { success: true, assignments };

    } catch (error) {
        // Categorize errors
        if (error.message.includes("at least 2 participants")) {
            // Not enough participants
            return { success: false, reason: "insufficient_participants", error };
        } else if (error.message.includes("not found")) {
            // Room doesn't exist
            return { success: false, reason: "room_not_found", error };
        } else if (error.message.includes("Unable to generate")) {
            // Algorithm couldn't find valid assignment (rare)
            return { success: false, reason: "algorithm_failed", error };
        } else {
            // Unknown error
            return { success: false, reason: "unknown", error };
        }
    }
}

// ============================================================================
// Export examples for documentation
// ============================================================================

export {
    exampleStartDraw,
    exampleDashboardListener,
    ReactDashboardExample,
    exampleCheckDrawStatus,
    exampleErrorHandling,
    htmlExample,
};
