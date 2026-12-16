import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";

function Category() {
  // The venue's database ID comes from the URL, e.g. /category/3
  const { id: categoryId } = useParams();

  const API_URL = import.meta.env.VITE_API_URL;

  const authHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("listify_token")}`,
    "Content-Type": "application/json",
  });

  // -----------------------------------------
  // VENUE (name loaded from the server)
  // -----------------------------------------
  const [venueName, setVenueName] = useState("");
  const [venueLoaded, setVenueLoaded] = useState(false);
  const [venueFound, setVenueFound] = useState(true);

  // -----------------------------------------
  // SUB-LIST STATE
  // -----------------------------------------
  const [subLists, setSubLists] = useState([]);
  const [selectedSubList, setSelectedSubList] = useState(null);

  const [newListName, setNewListName] = useState("");
  const [editingListId, setEditingListId] = useState(null);
  const [editingListName, setEditingListName] = useState("");

  // -----------------------------------------
  // TASK STATE
  // -----------------------------------------
  const [tasks, setTasks] = useState([]);

  const [newTask, setNewTask] = useState("");
  const [quantity, setQuantity] = useState("");

  // Task currently being edited (null when none)
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [editingTaskName, setEditingTaskName] = useState("");
  const [editingTaskQty, setEditingTaskQty] = useState("");

  // -----------------------------------------
  // UI STATE
  // -----------------------------------------
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showListModal, setShowListModal] = useState(false);

  // -----------------------------------------
  // LOAD VENUE NAME
  // -----------------------------------------
  useEffect(() => {
    const loadVenue = async () => {
      try {
        const response = await fetch(`${API_URL}/api/venues`, {
          headers: authHeaders(),
        });

        if (!response.ok) {
          throw new Error("Could not load venue");
        }

        const venues = await response.json();
        const found = venues.find(
          (venue) => String(venue.category_id) === String(categoryId)
        );

        setVenueFound(Boolean(found));
        setVenueName(found ? found.category_name : "");
      } catch (err) {
        console.error("Error loading venue:", err);
        setVenueFound(false);
      } finally {
        setVenueLoaded(true);
      }
    };

    loadVenue();
  }, [API_URL, categoryId]);

  // -----------------------------------------
  // LOAD SUB-LISTS
  // -----------------------------------------
  useEffect(() => {
    if (!categoryId) {
      return;
    }

    const fetchSubLists = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `${API_URL}/api/categories/${categoryId}/sub-lists`,
          { headers: authHeaders() }
        );

        if (!response.ok) {
          throw new Error(
            `Failed to fetch sub-lists. Server returned ${response.status}`
          );
        }

        const data = await response.json();

        setSubLists(data);
      } catch (error) {
        console.error("Error fetching sub-lists:", error);
        setError("Could not load lists. Please refresh the page.");
      } finally {
        setLoading(false);
      }
    };

    fetchSubLists();
  }, [API_URL, categoryId]);

  // -----------------------------------------
  // LOAD TASKS FOR SELECTED SUB-LIST
  // -----------------------------------------
  useEffect(() => {
    if (!selectedSubList) {
      return;
    }

    const fetchSubListTasks = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `${API_URL}/api/sub-lists/${selectedSubList.sub_list_id}/items`,
          { headers: authHeaders() }
        );

        if (!response.ok) {
          throw new Error(
            `Failed to fetch tasks. Server returned ${response.status}`
          );
        }

        const data = await response.json();

        const formattedTasks = data.map((item) => ({
          id: item.item_id,
          name: item.item_name,
          quantity: item.quantity,
          completed: item.is_completed,
        }));

        setTasks(formattedTasks);
      } catch (error) {
        console.error("Error fetching sub-list tasks:", error);
        setError("Could not load tasks. Please refresh the page.");
      } finally {
        setLoading(false);
      }
    };

    fetchSubListTasks();
  }, [API_URL, selectedSubList]);

  // -----------------------------------------
  // ADD NEW SUB-LIST
  // -----------------------------------------
  const handleAddList = async () => {
    if (newListName.trim() === "") {
      return;
    }

    try {
      setError("");

      const response = await fetch(
        `${API_URL}/api/categories/${categoryId}/sub-lists`,
        {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({
            sub_list_name: newListName.trim(),
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);

        throw new Error(
          errorData?.message ||
            `Failed to create list. Server returned ${response.status}`
        );
      }

      const newList = await response.json();

      setSubLists((currentLists) => [
        ...currentLists,
        {
          ...newList,
          task_count: 0,
        },
      ]);

      setNewListName("");
      setShowListModal(false);
    } catch (error) {
      console.error("Error adding list:", error);
      setError(
        error.message || "Could not create the list. Please try again."
      );
    }
  };

  // -----------------------------------------
  // START EDITING SUB-LIST
  // -----------------------------------------
  const startEditingList = (list) => {
    setEditingListId(list.sub_list_id);
    setEditingListName(list.sub_list_name);
  };

  // -----------------------------------------
  // SAVE EDITED SUB-LIST
  // -----------------------------------------
  const handleEditList = async (listId) => {
    if (editingListName.trim() === "") {
      return;
    }

    try {
      setError("");

      const response = await fetch(`${API_URL}/api/sub-lists/${listId}`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({
          sub_list_name: editingListName.trim(),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);

        throw new Error(
          errorData?.message ||
            `Failed to edit list. Server returned ${response.status}`
        );
      }

      const updatedList = await response.json();

      setSubLists((currentLists) =>
        currentLists.map((list) =>
          list.sub_list_id === listId
            ? { ...list, sub_list_name: updatedList.sub_list_name }
            : list
        )
      );

      setEditingListId(null);
      setEditingListName("");
    } catch (error) {
      console.error("Error editing list:", error);
      setError(
        error.message || "Could not edit the list. Please try again."
      );
    }
  };

  // -----------------------------------------
  // DELETE SUB-LIST
  // -----------------------------------------
  const handleDeleteList = async (list) => {
    if (list.task_count > 0) {
      window.alert(
        "This list contains tasks. Please clear its tasks before deleting the list."
      );
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete "${list.sub_list_name}"?`
    );

    if (!confirmed) {
      return;
    }

    try {
      setError("");

      const response = await fetch(
        `${API_URL}/api/sub-lists/${list.sub_list_id}`,
        {
          method: "DELETE",
          headers: authHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error(
          `Failed to delete list. Server returned ${response.status}`
        );
      }

      setSubLists((currentLists) =>
        currentLists.filter(
          (currentList) => currentList.sub_list_id !== list.sub_list_id
        )
      );
    } catch (error) {
      console.error("Error deleting list:", error);
      setError(
        error.message || "Could not delete the list. Please try again."
      );
    }
  };

  // -----------------------------------------
  // OPEN / GO BACK
  // -----------------------------------------
  const openSubList = (list) => {
    setSelectedSubList(list);
    setTasks([]);
  };

  const backToLists = () => {
    setSelectedSubList(null);
    setTasks([]);
    setEditingTaskId(null);
    setError("");
  };

  // -----------------------------------------
  // OPEN ADD TASK MODAL
  // -----------------------------------------
  const openTaskModal = () => {
    setNewTask("");
    setQuantity("");
    setError("");
    setShowTaskModal(true);
  };

  // -----------------------------------------
  // ADD NEW TASK (quantity is optional)
  // -----------------------------------------
  const handleAddTask = async () => {
    if (newTask.trim() === "") {
      setError("Please enter a task name.");
      return;
    }

    try {
      setError("");

      const body = {
        category_id: categoryId,
        item_name: newTask.trim(),
        quantity: quantity.trim(),
        priority: "Normal",
        sub_list_id: selectedSubList.sub_list_id,
      };

      const response = await fetch(`${API_URL}/api/items`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);

        throw new Error(
          errorData?.message ||
            `Failed to add task. Server returned ${response.status}`
        );
      }

      const savedTask = await response.json();

      const task = {
        id: savedTask.item_id,
        name: savedTask.item_name,
        quantity: savedTask.quantity,
        completed: savedTask.is_completed,
      };

      setTasks((currentTasks) => [task, ...currentTasks]);

      setSubLists((currentLists) =>
        currentLists.map((list) =>
          list.sub_list_id === selectedSubList.sub_list_id
            ? { ...list, task_count: Number(list.task_count || 0) + 1 }
            : list
        )
      );

      setNewTask("");
      setQuantity("");
      setShowTaskModal(false);
    } catch (error) {
      console.error("Error adding task:", error);
      setError(error.message || "Could not add task. Please try again.");
    }
  };

  // -----------------------------------------
  // START / CANCEL / SAVE TASK EDIT
  // -----------------------------------------
  const startEditingTask = (task) => {
    setEditingTaskId(task.id);
    setEditingTaskName(task.name);
    setEditingTaskQty(task.quantity || "");
    setError("");
  };

  const cancelEditingTask = () => {
    setEditingTaskId(null);
    setEditingTaskName("");
    setEditingTaskQty("");
  };

  const handleSaveTask = async (taskId) => {
    if (editingTaskName.trim() === "") {
      setError("Task name cannot be empty.");
      return;
    }

    try {
      setError("");

      const response = await fetch(`${API_URL}/api/items/${taskId}`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({
          item_name: editingTaskName.trim(),
          quantity: editingTaskQty.trim(),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);

        throw new Error(
          errorData?.message ||
            `Failed to edit task. Server returned ${response.status}`
        );
      }

      const updated = await response.json();

      setTasks((currentTasks) =>
        currentTasks.map((task) =>
          task.id === taskId
            ? {
                ...task,
                name: updated.item_name,
                quantity: updated.quantity,
              }
            : task
        )
      );

      cancelEditingTask();
    } catch (error) {
      console.error("Error editing task:", error);
      setError(error.message || "Could not edit task. Please try again.");
    }
  };

  // -----------------------------------------
  // COMPLETE / UNCOMPLETE TASK
  // -----------------------------------------
  const handleToggleTask = async (taskId) => {
    try {
      setError("");

      const response = await fetch(`${API_URL}/api/items/${taskId}/toggle`, {
        method: "PATCH",
        headers: authHeaders(),
      });

      if (!response.ok) {
        throw new Error(
          `Failed to update task. Server returned ${response.status}`
        );
      }

      const updatedTask = await response.json();

      setTasks((currentTasks) =>
        currentTasks.map((task) =>
          task.id === taskId
            ? { ...task, completed: updatedTask.is_completed }
            : task
        )
      );
    } catch (error) {
      console.error("Error updating task:", error);
      setError("Could not update task. Please try again.");
    }
  };

  // -----------------------------------------
  // DELETE ONE TASK
  // -----------------------------------------
  const handleDeleteTask = async (taskId) => {
    try {
      setError("");

      const response = await fetch(`${API_URL}/api/items/${taskId}`, {
        method: "DELETE",
        headers: authHeaders(),
      });

      if (!response.ok) {
        throw new Error(
          `Failed to delete task. Server returned ${response.status}`
        );
      }

      setTasks((currentTasks) =>
        currentTasks.filter((task) => task.id !== taskId)
      );

      setSubLists((currentLists) =>
        currentLists.map((list) =>
          list.sub_list_id === selectedSubList.sub_list_id
            ? {
                ...list,
                task_count: Math.max(0, Number(list.task_count || 0) - 1),
              }
            : list
        )
      );
    } catch (error) {
      console.error("Error deleting task:", error);
      setError("Could not delete task. Please try again.");
    }
  };

  // -----------------------------------------
  // CLEAR ALL TASKS IN THE SELECTED LIST
  // -----------------------------------------
  const handleClearAll = async () => {
    if (tasks.length === 0) {
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete all ${tasks.length} tasks from ${selectedSubList.sub_list_name}?`
    );

    if (!confirmed) {
      return;
    }

    try {
      setError("");

      const response = await fetch(
        `${API_URL}/api/sub-lists/${selectedSubList.sub_list_id}/items`,
        {
          method: "DELETE",
          headers: authHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error(
          `Failed to clear tasks. Server returned ${response.status}`
        );
      }

      setTasks([]);

      setSubLists((currentLists) =>
        currentLists.map((list) =>
          list.sub_list_id === selectedSubList.sub_list_id
            ? { ...list, task_count: 0 }
            : list
        )
      );
    } catch (error) {
      console.error("Error clearing tasks:", error);
      setError("Could not clear tasks. Please try again.");
    }
  };

  // -----------------------------------------
  // VENUE LOADING / NOT FOUND
  // -----------------------------------------
  if (!venueLoaded) {
    return (
      <div className="category-page">
        <div className="loading-tasks">Loading...</div>
      </div>
    );
  }

  if (!venueFound) {
    return (
      <div className="category-page">
        <div className="category-header">
          <Link to="/" className="back-button">
            ← Back to Home
          </Link>

          <h1>Venue not found</h1>
          <p>This venue may have been deleted. Go back to Home and choose another.</p>
        </div>
      </div>
    );
  }

  // -----------------------------------------
  // LIST VIEW (choose a sub-list)
  // -----------------------------------------
  if (!selectedSubList) {
    const listCount = subLists.length;

    // Total tasks across every list in this venue
    const totalTasks = subLists.reduce(
      (sum, list) => sum + Number(list.task_count || 0),
      0
    );

    return (
      <div className="category-page">
        <div className="cat-hero">
          <Link to="/" className="back-button">
            ← Back to Home
          </Link>

          <div className="cat-hero-main">
            <div>
              <h1>{venueName}</h1>
              <p>
                {totalTasks} {totalTasks === 1 ? "task" : "tasks"} in total
                across {listCount} {listCount === 1 ? "list" : "lists"} ✨
              </p>
            </div>
          </div>
        </div>

        <div className="task-section">
          <div className="task-title-row">
            <div>
              <h2>Your Lists</h2>

              <p>
                {loading
                  ? "Loading lists..."
                  : `${listCount} ${listCount === 1 ? "list" : "lists"}`}
              </p>
            </div>

            <button
              className="add-task-button"
              onClick={() => {
                setNewListName("");
                setError("");
                setShowListModal(true);
              }}
            >
              + Add New List
            </button>
          </div>

          {error && <div className="task-error">{error}</div>}

          {loading && <div className="loading-tasks">Loading lists...</div>}

          {!loading && listCount === 0 && (
            <div className="empty-tasks">
              <div className="empty-icon">📋</div>

              <h3>No lists yet</h3>

              <p>Create your first list for {venueName}.</p>

              <button
                className="empty-add-button"
                onClick={() => {
                  setNewListName("");
                  setError("");
                  setShowListModal(true);
                }}
              >
                + Add New List
              </button>
            </div>
          )}

          {!loading && listCount > 0 && (
            <div className="sub-list-container">
              {subLists.map((list) => {
                const taskCount = Number(list.task_count || 0);

                return (
                  <div key={list.sub_list_id} className="sub-list-card">
                    {editingListId === list.sub_list_id ? (
                      <div className="edit-list-row">
                        <input
                          type="text"
                          value={editingListName}
                          onChange={(e) => setEditingListName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              handleEditList(list.sub_list_id);
                            }
                          }}
                          autoFocus
                        />

                        <button
                          className="save-list-btn"
                          onClick={() => handleEditList(list.sub_list_id)}
                        >
                          Save
                        </button>

                        <button
                          className="cancel-list-btn"
                          onClick={() => {
                            setEditingListId(null);
                            setEditingListName("");
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          className="sub-list-main"
                          onClick={() => openSubList(list)}
                        >
                          <span className="sub-list-icon">📋</span>

                          <span className="sub-list-info">
                            <strong>{list.sub_list_name}</strong>

                            <small>
                              {taskCount}{" "}
                              {taskCount === 1 ? "task" : "tasks"}
                            </small>
                          </span>

                          <span className="sub-list-arrow">→</span>
                        </button>

                        <div className="sub-list-actions">
                          <button
                            type="button"
                            onClick={() => startEditingList(list)}
                            title="Edit list"
                            aria-label={`Edit ${list.sub_list_name}`}
                          >
                            ✏️
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteList(list)}
                            title="Delete list"
                            aria-label={`Delete ${list.sub_list_name}`}
                          >
                            🗑️
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {showListModal && (
          <div className="modal-overlay">
            <div className="task-modal">
              <button
                className="modal-close"
                onClick={() => setShowListModal(false)}
              >
                ×
              </button>

              <div className="modal-icon">📋</div>

              <h2>Add New List</h2>

              <p>Create a new list inside {venueName}.</p>

              <input
                className="task-input"
                type="text"
                placeholder="List name"
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleAddList();
                  }
                }}
                autoFocus
              />

              <div className="modal-buttons">
                <button
                  className="cancel-button"
                  onClick={() => setShowListModal(false)}
                >
                  Cancel
                </button>

                <button className="modal-add-button" onClick={handleAddList}>
                  Add List
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // -----------------------------------------
  // TASK VIEW (tasks inside a selected list)
  // -----------------------------------------
  const taskCountText = loading
    ? "Loading tasks..."
    : tasks.length === 0
    ? "No tasks added yet"
    : `${tasks.length} ${tasks.length === 1 ? "task" : "tasks"}`;

  return (
    <div className="category-page">
      <div className="cat-hero">
        <button className="back-button back-button-link" onClick={backToLists}>
          ← Back to {venueName}
        </button>

        <div className="cat-hero-main">
          <div>
            <h1>{selectedSubList.sub_list_name}</h1>
            <p>{venueName} • Tick things off as you go ✨</p>
          </div>
        </div>
      </div>

      <div className="task-section">
        <div className="task-title-row">
          <div>
            <h2>My Tasks</h2>
            <p>{taskCountText}</p>
          </div>

          <button
            className="clear-all-btn"
            onClick={handleClearAll}
            disabled={tasks.length === 0 || loading}
          >
            Clear All
          </button>
        </div>

        {error && <div className="task-error">{error}</div>}

        {loading && <div className="loading-tasks">Loading tasks...</div>}

        {!loading && tasks.length === 0 && (
          <div className="empty-tasks">
            <div className="empty-icon">📝</div>

            <h3>No tasks yet</h3>

            <p>Add something you need to remember.</p>

            <button className="empty-add-button" onClick={openTaskModal}>
              + Add Task
            </button>
          </div>
        )}

        {!loading && tasks.length > 0 && (
          <div className="task-list">
            {tasks.map((task) =>
              editingTaskId === task.id ? (
                <div key={task.id} className="task-item task-item-editing">
                  <div className="task-edit-fields">
                    <input
                      className="task-input"
                      type="text"
                      value={editingTaskName}
                      onChange={(e) => setEditingTaskName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleSaveTask(task.id);
                        if (e.key === "Escape") cancelEditingTask();
                      }}
                      autoFocus
                    />

                    <input
                      className="task-input"
                      type="text"
                      placeholder="Quantity (optional)"
                      value={editingTaskQty}
                      onChange={(e) => setEditingTaskQty(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleSaveTask(task.id);
                        if (e.key === "Escape") cancelEditingTask();
                      }}
                    />
                  </div>

                  <div className="task-edit-buttons">
                    <button
                      className="save-list-btn"
                      onClick={() => handleSaveTask(task.id)}
                    >
                      Save
                    </button>

                    <button className="cancel-list-btn" onClick={cancelEditingTask}>
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  key={task.id}
                  className={`task-item ${task.completed ? "completed-task" : ""}`}
                >
                  <label className="task-left">
                    <input
                      type="checkbox"
                      className="task-checkbox"
                      checked={task.completed}
                      onChange={() => handleToggleTask(task.id)}
                    />

                    <span className="task-content">
                      <span className="task-name">{task.name}</span>

                      {task.quantity && (
                        <span className="task-quantity">
                          <span className="task-quantity-label">Qty</span>
                          {task.quantity}
                        </span>
                      )}
                    </span>
                  </label>

                  <div className="task-actions">
                    <button
                      type="button"
                      className="edit-task-btn"
                      onClick={() => startEditingTask(task)}
                      title="Edit task"
                      aria-label={`Edit ${task.name}`}
                    >
                      ✏️
                    </button>

                    <button
                      type="button"
                      className="delete-btn"
                      onClick={() => handleDeleteTask(task.id)}
                      title="Delete task"
                      aria-label={`Delete ${task.name}`}
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              )
            )}
          </div>
        )}

        <button
          className="add-task-button task-bottom-add"
          onClick={openTaskModal}
        >
          + Add Task
        </button>
      </div>

      {showTaskModal && (
        <div className="modal-overlay">
          <div className="task-modal task-modal-pastel">
            <button
              className="modal-close"
              onClick={() => setShowTaskModal(false)}
            >
              ×
            </button>

            <div className="modal-icon">📝</div>

            <h2>Add New Task</h2>

            <p>Add a task. Quantity is optional.</p>

            {error && <div className="task-error">{error}</div>}

            <label className="modal-label">
              Task
              <input
                className="task-input"
                type="text"
                placeholder="What do you need?"
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
                autoFocus
              />
            </label>

            <label className="modal-label">
              Quantity <span className="modal-optional">(optional)</span>
              <input
                className="task-input quantity-input"
                type="text"
                placeholder="e.g. 2 kg, 1 packet"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleAddTask();
                  }
                }}
              />
            </label>

            <div className="modal-buttons">
              <button className="cancel-button" onClick={() => setShowTaskModal(false)}>
                Cancel
              </button>

              <button className="modal-add-button" onClick={handleAddTask}>
                Add Task
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Category;