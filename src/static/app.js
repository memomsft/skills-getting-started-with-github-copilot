document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");
  let latestActivitiesRequest = 0;

  function createParticipantsSection(activityName, participants) {
    const section = document.createElement("div");
    section.className = "participants";

    const heading = document.createElement("h5");
    heading.textContent = "Participants";

    const count = document.createElement("span");
    count.className = "participants-count";
    count.textContent = participants.length;
    heading.appendChild(count);
    section.appendChild(heading);

    if (participants.length === 0) {
      const empty = document.createElement("p");
      empty.className = "participants-empty";
      empty.textContent = "No one has signed up yet. Be the first!";
      section.appendChild(empty);
      return section;
    }

    const list = document.createElement("ul");
    const errorMessage = document.createElement("p");
    errorMessage.className = "participants-error hidden";
    errorMessage.setAttribute("role", "alert");
    participants.forEach((email) => {
      const item = document.createElement("li");
      const label = document.createElement("span");
      label.textContent = email;

      const removeButton = document.createElement("button");
      removeButton.type = "button";
      removeButton.className = "participant-remove";
      removeButton.setAttribute("aria-label", `Unregister ${email} from ${activityName}`);
      removeButton.title = `Unregister ${email}`;
      removeButton.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m5 4v6m4-6v6"/></svg>`;
      removeButton.addEventListener("click", async () => {
        removeButton.disabled = true;
        errorMessage.classList.add("hidden");
        try {
          const response = await fetch(
            `/activities/${encodeURIComponent(activityName)}/signup?email=${encodeURIComponent(email)}`,
            { method: "DELETE" }
          );
          if (!response.ok) {
            const result = await response.json();
            throw new Error(result.detail || "Failed to unregister participant.");
          }
          await fetchActivities();
        } catch (error) {
          errorMessage.textContent = `Failed to unregister participant: ${error.message}`;
          errorMessage.classList.remove("hidden");
          console.error("Error unregistering participant:", error);
          removeButton.disabled = false;
        }
      });

      item.append(label, removeButton);
      list.appendChild(item);
    });
    section.appendChild(list);
    section.appendChild(errorMessage);

    return section;
  }

  // Function to fetch activities from API
  async function fetchActivities() {
    const requestId = ++latestActivitiesRequest;
    try {
      const response = await fetch("/activities", { cache: "no-store" });
      if (!response.ok) {
        throw new Error("Failed to load activities.");
      }
      const activities = await response.json();
      if (requestId !== latestActivitiesRequest) {
        return;
      }

      // Clear loading message and previous options (keeping the placeholder)
      const selectedActivity = activitySelect.value;
      activitiesList.innerHTML = "";
      activitySelect.length = 1;

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft = details.max_participants - details.participants.length;

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p><strong>Availability:</strong> ${spotsLeft} spots left</p>
        `;

        activityCard.appendChild(createParticipantsSection(name, details.participants));
        activitiesList.appendChild(activityCard);

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
      activitySelect.value = selectedActivity;
    } catch (error) {
      if (requestId !== latestActivitiesRequest) {
        return;
      }
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        signupForm.reset();
        fetchActivities();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
