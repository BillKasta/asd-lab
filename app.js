
"use strict";

/* ========================================
   1. ΕΙΚΟΝΙΚΑ ΔΕΔΟΜΕΝΑ ΑΙΘΟΥΣΩΝ
======================================== */

const rooms = [
    {
        id: "A1",
        name: "Αίθουσα Α1",
        capacity: 4,
        description: "Κατάλληλη για μικρές ομάδες.",
        unavailableHours: ["11:00", "14:00"]
    },
    {
        id: "A2",
        name: "Αίθουσα Α2",
        capacity: 6,
        description: "Αίθουσα ομαδικής μελέτης.",
        unavailableHours: ["10:00", "13:00", "16:00"]
    },
    {
        id: "B1",
        name: "Αίθουσα Β1",
        capacity: 8,
        description: "Μεγάλη αίθουσα για συνεργατική μελέτη.",
        unavailableHours: ["09:00", "12:00", "15:00"]
    },
    {
        id: "B2",
        name: "Αίθουσα Β2",
        capacity: 2,
        description: "Ήσυχος χώρος ατομικής μελέτης.",
        unavailableHours: ["10:00", "14:00", "17:00"]
    },
    {
        id: "Γ1",
        name: "Αίθουσα Γ1",
        capacity: 2,
        description: "Μελέτη με μουσική",
        unavailableHours: ["10:00", "14:00", "17:00"]
    }
];

const availableHours = [
    "09:00", "10:00", "11:00",
    "12:00", "13:00", "14:00",
    "15:00", "16:00", "17:00",
    "18:00", "19:00"
];

const API_ROOMS = "/api/rooms";
const API_BOOKINGS = "/api/bookings";

let applicationMode = "unknown";
let searchRequestNumber = 0;

/* ========================================
   2. ΒΟΗΘΗΤΙΚΕΣ ΣΥΝΑΡΤΗΣΕΙΣ
======================================== */

function getToday() {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function formatDate(dateString) {
    const date = new Date(`${dateString}T12:00:00`);

    return new Intl.DateTimeFormat("el-GR", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    }).format(date);
}

function getEndTime(time) {
    const hour = Number(time.split(":")[0]);

    return `${String(hour + 1).padStart(2, "0")}:00`;
}

function isValidDate(dateString) {
    if (
        typeof dateString !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(dateString)
    ) {
        return false;
    }

    const date = new Date(`${dateString}T12:00:00`);

    if (Number.isNaN(date.getTime())) {
        return false;
    }

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    const normalizedDate = `${year}-${month}-${day}`;

    return normalizedDate === dateString &&
           dateString >= getToday();
}

function isValidTime(time) {
    return availableHours.includes(time);
}

function isFutureSlot(dateString, time) {
    const slot = new Date(`${dateString}T${time}:00`);

    return !Number.isNaN(slot.getTime()) &&
           slot.getTime() > Date.now();
}

function isRoomAvailable(room, dateString, time) {
    if (
        !isValidDate(dateString) ||
        !isValidTime(time) ||
        !isFutureSlot(dateString, time)
    ) {
        return false;
    }

    const date = new Date(`${dateString}T12:00:00`);

    // Η βιβλιοθήκη είναι κλειστή τις Κυριακές.
    if (date.getDay() === 0) {
        return false;
    }

    // Εικονικό σενάριο πλήρους μη διαθεσιμότητας.
    if (time === "19:00") {
        return false;
    }

    return !room.unavailableHours.includes(time);
}

function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text !== undefined) {
        element.textContent = text;
    }

    return element;
}

/* ========================================
   3. ΕΛΕΓΧΟΣ ΠΕΔΙΩΝ ΚΑΙ ΠΡΟΣΒΑΣΙΜΟΤΗΤΑ
======================================== */

function showFieldError(field, errorElement, message) {
    field.setAttribute("aria-invalid", "true");
    errorElement.textContent = message;
}

function clearFieldError(field, errorElement) {
    field.removeAttribute("aria-invalid");
    errorElement.textContent = "";
}

function setupErrorClearing(field, errorElement) {
    const clear = () => {
        clearFieldError(field, errorElement);
    };

    field.addEventListener("input", clear);
    field.addEventListener("change", clear);
}

function showSearchErrorSummary(messages) {
    const summary = document.getElementById(
        "search-error-summary"
    );

    if (!summary) {
        return;
    }

    summary.replaceChildren();

    const paragraph = createElement(
        "p",
        "",
        "Η αναζήτηση δεν ολοκληρώθηκε. " +
        messages.join(" ")
    );

    summary.appendChild(paragraph);
    summary.hidden = false;
}

function clearSearchErrorSummary() {
    const summary = document.getElementById(
        "search-error-summary"
    );

    if (!summary) {
        return;
    }

    summary.hidden = true;
    summary.replaceChildren();
}

/* ========================================
   4. ΛΕΙΤΟΥΡΓΙΑ ΕΠΙΔΕΙΞΗΣ
======================================== */

// Εμφανίζει ενημέρωση ότι δεν υπάρχει backend.
function activateDemoMode() {
    applicationMode = "demo";

    let notice = document.getElementById(
        "demo-mode-notice"
    );

    if (notice) {
        return;
    }

    notice = createElement(
        "div",
        "panel",
        ""
    );

    notice.id = "demo-mode-notice";
    notice.setAttribute("role", "status");
    notice.setAttribute("aria-live", "polite");

    const title = createElement(
        "h2",
        "",
        "Λειτουργία επίδειξης"
    );

    const description = createElement(
        "p",
        "",
        "Δεν υπάρχει διαθέσιμη σύνδεση με τον server. " +
        "Η εφαρμογή χρησιμοποιεί εικονικά δεδομένα. " +
        "Μπορείτε να αναζητήσετε αίθουσες και να " +
        "δοκιμάσετε τη διαδικασία κράτησης, " +
        "αλλά οι κρατήσεις δεν αποθηκεύονται."
    );

    notice.append(title, description);

    const main = document.querySelector("main");
    const intro = main.querySelector(".intro-section");

    if (intro) {
        intro.insertAdjacentElement("afterend", notice);
    } else {
        main.prepend(notice);
    }
}

// Χρησιμοποιείται όταν δεν λειτουργεί το API.
function getDemoRooms(date, time) {
    return rooms.map(room => ({
        ...room,
        free: isRoomAvailable(room, date, time)
    }));
}

/* ========================================
   5. ΕΠΙΚΟΙΝΩΝΙΑ ΜΕ ΤΟ BACKEND
======================================== */

// Επιστρέφει JSON ή εμφανίζει κατάλληλο σφάλμα.
//
// Τα σφάλματα HTTP 400, 409 και 500 δεν σημαίνουν
// απαραίτητα ότι ο server είναι εκτός λειτουργίας.
//
// Σε περίπτωση απουσίας API, όπως στο GitHub Pages,
// επιστρέφεται σφάλμα με offline = true.

async function apiRequest(url, options = {}) {
    let response;

    try {
        response = await fetch(url, {
            ...options,
            headers: {
                "Accept": "application/json",
                ...(options.headers || {})
            }
        });
    } catch (error) {
        const offlineError = new Error(
            "Δεν είναι διαθέσιμη η σύνδεση με τον server."
        );

        offlineError.offline = true;
        throw offlineError;
    }

    const contentType = response.headers.get(
        "content-type"
    ) || "";

    // Σε στατική φιλοξενία το API δεν υπάρχει.
    if (response.status === 404) {
        const offlineError = new Error(
            "Το API δεν είναι διαθέσιμο."
        );

        offlineError.offline = true;
        throw offlineError;
    }

    if (!contentType.includes("application/json")) {
        const error = new Error(
            "Ο server επέστρεψε μη αναμενόμενη απάντηση."
        );

        // Ένα HTML 404/405/200 από στατικό hosting
        // δεν αποτελεί έγκυρη απάντηση API.
        if (
            response.status === 405 ||
            response.ok
        ) {
            error.offline = true;
        }

        throw error;
    }

    let data;

    try {
        data = await response.json();
    } catch (error) {
        throw new Error(
            "Δεν ήταν δυνατή η ανάγνωση της απάντησης."
        );
    }

    if (!response.ok) {
        const apiError = new Error(
            typeof data.error === "string"
                ? data.error
                : "Παρουσιάστηκε σφάλμα στον server."
        );

        apiError.status = response.status;
        throw apiError;
    }

    return {
        status: response.status,
        data: data
    };
}

// Αναζητά αίθουσες στο backend.
async function fetchRooms(date, time) {
    if (applicationMode === "demo") {
        return getDemoRooms(date, time);
    }

    const parameters = new URLSearchParams({
        date: date,
        time: time
    });

    try {
        const result = await apiRequest(
            `${API_ROOMS}?${parameters.toString()}`
        );

        if (!Array.isArray(result.data)) {
            throw new Error(
                "Μη έγκυρη λίστα αιθουσών από τον server."
            );
        }

        applicationMode = "online";

        return result.data;

    } catch (error) {
        if (error.offline) {
            activateDemoMode();
            return getDemoRooms(date, time);
        }

        throw error;
    }
}

/* ========================================
   6. ΑΡΧΙΚΗ ΣΕΛΙΔΑ - ΑΝΑΖΗΤΗΣΗ
======================================== */

function initializeHomePage() {
    const searchForm = document.getElementById(
        "search-form"
    );

    const dateInput = document.getElementById(
        "search-date"
    );

    const timeInput = document.getElementById(
        "search-time"
    );

    const dateError = document.getElementById(
        "date-error"
    );

    const timeError = document.getElementById(
        "time-error"
    );

    const resultsMessage = document.getElementById(
        "results-message"
    );

    const roomResults = document.getElementById(
        "room-results"
    );

    const resultsTitle = document.getElementById(
        "results-title"
    );

    const submitButton = searchForm.querySelector(
        'button[type="submit"]'
    );

    dateInput.min = getToday();

    setupErrorClearing(dateInput, dateError);
    setupErrorClearing(timeInput, timeError);

    searchForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const date = dateInput.value;
        const time = timeInput.value;

        clearFieldError(dateInput, dateError);
        clearFieldError(timeInput, timeError);
        clearSearchErrorSummary();

        const errorMessages = [];
        let firstInvalidField = null;

        if (date === "") {
            const message = "Παρακαλώ επιλέξτε ημερομηνία.";

            showFieldError(dateInput, dateError, message);
            errorMessages.push(message);
            firstInvalidField = dateInput;

        } else if (!isValidDate(date)) {
            const message =
                "Επιλέξτε έγκυρη σημερινή ή μελλοντική ημερομηνία.";

            showFieldError(dateInput, dateError, message);
            errorMessages.push(message);
            firstInvalidField = dateInput;
        }

        if (time === "") {
            const message = "Παρακαλώ επιλέξτε ώρα.";

            showFieldError(timeInput, timeError, message);
            errorMessages.push(message);
            firstInvalidField ??= timeInput;

        } else if (!isValidTime(time)) {
            const message = "Επιλέξτε έγκυρη ώρα.";

            showFieldError(timeInput, timeError, message);
            errorMessages.push(message);
            firstInvalidField ??= timeInput;

        } else if (
            isValidDate(date) &&
            !isFutureSlot(date, time)
        ) {
            const message =
                "Η επιλεγμένη ώρα έχει ήδη περάσει.";

            showFieldError(timeInput, timeError, message);
            errorMessages.push(message);
            firstInvalidField ??= timeInput;
        }

        if (firstInvalidField) {
            roomResults.replaceChildren();

            showSearchErrorSummary(errorMessages);

            resultsMessage.textContent =
                "Διορθώστε τα πεδία της αναζήτησης.";

            firstInvalidField.focus();
            return;
        }

        const requestNumber = ++searchRequestNumber;

        submitButton.disabled = true;

        resultsMessage.textContent =
            "Γίνεται αναζήτηση διαθέσιμων αιθουσών...";

        roomResults.replaceChildren();

        try {
            const roomList = await fetchRooms(date, time);

            // Αγνοούμε παλαιότερες απαντήσεις.
            if (requestNumber !== searchRequestNumber) {
                return;
            }

            displayRooms(
                date,
                time,
                roomList,
                roomResults,
                resultsMessage
            );

            resultsTitle.focus();

        } catch (error) {
            if (requestNumber !== searchRequestNumber) {
                return;
            }

            resultsMessage.textContent =
                error.message ||
                "Η αναζήτηση δεν ολοκληρώθηκε.";

            showSearchErrorSummary([
                resultsMessage.textContent
            ]);

            resultsTitle.focus();

        } finally {
            if (requestNumber === searchRequestNumber) {
                submitButton.disabled = false;
            }
        }
    });
}

/* ========================================
   7. ΕΜΦΑΝΙΣΗ ΑΠΟΤΕΛΕΣΜΑΤΩΝ
======================================== */

function displayRooms(date, time, roomList, container, message) {
    container.replaceChildren();

    const availableRooms = roomList.filter(
        room => room.free === true
    );

    if (availableRooms.length === 0) {
        message.textContent =
            "Δεν βρέθηκαν διαθέσιμες αίθουσες " +
            `για ${formatDate(date)}, ώρα ${time}.`;

        const emptyState = createElement(
            "div",
            "empty-state"
        );

        const title = createElement(
            "h3",
            "",
            "Καμία διαθέσιμη αίθουσα"
        );

        const description = createElement(
            "p",
            "",
            "Δοκιμάστε άλλη ημερομηνία ή ώρα " +
            "και πραγματοποιήστε νέα αναζήτηση."
        );

        emptyState.append(title, description);
        container.appendChild(emptyState);

        return;
    }

    message.textContent =
        `Βρέθηκαν ${availableRooms.length} διαθέσιμες αίθουσες ` +
        `για ${formatDate(date)}, ώρα ${time}.`;

    roomList.forEach(function(room) {
        const available = room.free === true;

        const card = createElement(
            "article",
            "room-card"
        );

        const title = createElement(
            "h3",
            "",
            room.name
        );

        const capacity = createElement(
            "p",
            "",
            `Χωρητικότητα: ${room.capacity} άτομα`
        );

        const description = createElement(
            "p",
            "",
            room.description
        );

        const status = createElement(
            "p",
            available
                ? "status status-available"
                : "status status-unavailable",
            available ? "Διαθέσιμη" : "Μη διαθέσιμη"
        );

        card.append(title, capacity, description, status);

        if (available) {
            const bookingLink = createElement(
                "a",
                "button button-primary",
                `Κράτηση ${room.name}`
            );

            const parameters = new URLSearchParams({
                room: room.id,
                date: date,
                time: time
            });

            bookingLink.href =
                `kratisi.html?${parameters.toString()}`;

            card.appendChild(bookingLink);
        }

        container.appendChild(card);
    });
}

/* ========================================
   8. ΣΕΛΙΔΑ ΚΡΑΤΗΣΗΣ
======================================== */

async function initializeBookingPage() {
    const parameters = new URLSearchParams(
        window.location.search
    );

    const roomId = parameters.get("room");
    const date = parameters.get("date");
    const time = parameters.get("time");

    const bookingContent = document.getElementById(
        "booking-content"
    );

    const unavailableContent = document.getElementById(
        "booking-unavailable"
    );

    const unavailableMessage = document.getElementById(
        "unavailable-message"
    );

    // Επιβεβαίωση ύπαρξης των παραμέτρων.
    if (!roomId || !date || !time) {
        unavailableContent.hidden = false;
        return;
    }

    const localRoom = rooms.find(
        room => room.id === roomId
    );

    if (
        !localRoom ||
        !isValidDate(date) ||
        !isValidTime(time) ||
        !isFutureSlot(date, time)
    ) {
        unavailableMessage.textContent =
            "Τα στοιχεία της κράτησης δεν είναι έγκυρα. " +
            "Επιστρέψτε στην αναζήτηση.";

        unavailableContent.hidden = false;
        return;
    }

    let selectedRoom;

    try {
        const roomList = await fetchRooms(date, time);

        selectedRoom = roomList.find(
            room => room.id === roomId
        );

    } catch (error) {
        unavailableMessage.textContent =
            error.message ||
            "Δεν ήταν δυνατός ο έλεγχος της αίθουσας.";

        unavailableContent.hidden = false;
        return;
    }

    if (!selectedRoom || selectedRoom.free !== true) {
        unavailableMessage.textContent =
            "Η επιλεγμένη αίθουσα δεν είναι διαθέσιμη " +
            "για τη συγκεκριμένη ημερομηνία και ώρα. " +
            "Επιστρέψτε στην αναζήτηση.";

        unavailableContent.hidden = false;
        return;
    }

    bookingContent.hidden = false;

    document.getElementById("selected-room").textContent =
        selectedRoom.name;

    document.getElementById("selected-capacity").textContent =
        `${selectedRoom.capacity} άτομα`;

    document.getElementById("selected-date").textContent =
        formatDate(date);

    document.getElementById("selected-time").textContent =
        `${time} – ${getEndTime(time)}`;

    initializeBookingForm(selectedRoom, date, time);
}

/* ========================================
   9. ΜΗΝΥΜΑΤΑ SERVER ΚΑΤΩ ΑΠΟ ΤΗ ΦΟΡΜΑ
======================================== */

function getBookingServerMessage() {
    let message = document.getElementById(
        "booking-server-message"
    );

    if (message) {
        return message;
    }

    const form = document.getElementById(
        "booking-form"
    );

    message = createElement("p", "field-error", "");

    message.id = "booking-server-message";
    message.setAttribute("role", "alert");
    message.setAttribute("aria-atomic", "true");
    message.setAttribute("tabindex", "-1");

    form.insertAdjacentElement("afterend", message);

    return message;
}

function showBookingServerError(text) {
    const message = getBookingServerMessage();

    message.textContent = text;

    // Μεταφορά εστίασης στο μήνυμα.
    message.focus();
}

function clearBookingServerError() {
    const message = document.getElementById(
        "booking-server-message"
    );

    if (message) {
        message.textContent = "";
    }
}

/* ========================================
   10. ΥΠΟΒΟΛΗ ΦΟΡΜΑΣ ΚΡΑΤΗΣΗΣ
======================================== */

function initializeBookingForm(room, date, time) {
    const bookingForm = document.getElementById(
        "booking-form"
    );

    const nameInput = document.getElementById(
        "student-name"
    );

    const emailInput = document.getElementById(
        "student-email"
    );

    const nameError = document.getElementById(
        "name-error"
    );

    const emailError = document.getElementById(
        "email-error"
    );

    const submitButton = bookingForm.querySelector(
        'button[type="submit"]'
    );

    setupErrorClearing(nameInput, nameError);
    setupErrorClearing(emailInput, emailError);

    nameInput.addEventListener(
        "input",
        clearBookingServerError
    );

    emailInput.addEventListener(
        "input",
        clearBookingServerError
    );

    bookingForm.addEventListener(
        "submit",
        async function(event) {
            event.preventDefault();

            const studentName = nameInput.value.trim();
            const studentEmail = emailInput.value.trim();

            clearFieldError(nameInput, nameError);
            clearFieldError(emailInput, emailError);
            clearBookingServerError();

            let firstInvalidField = null;

            // Έλεγχος ονοματεπωνύμου.
            if (studentName === "") {
                showFieldError(
                    nameInput,
                    nameError,
                    "Παρακαλώ συμπληρώστε το ονοματεπώνυμό σας."
                );

                firstInvalidField = nameInput;
            }

            // Έλεγχος email.
            if (studentEmail === "") {
                showFieldError(
                    emailInput,
                    emailError,
                    "Παρακαλώ συμπληρώστε το email σας."
                );

                firstInvalidField ??= emailInput;

            } else if (
                !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(studentEmail)
            ) {
                showFieldError(
                    emailInput,
                    emailError,
                    "Παρακαλώ εισάγετε έγκυρη διεύθυνση email."
                );

                firstInvalidField ??= emailInput;
            }

            if (firstInvalidField) {
                firstInvalidField.focus();
                return;
            }

            // Επανέλεγχος της ημερομηνίας.
            if (
                !isValidDate(date) ||
                !isFutureSlot(date, time)
            ) {
                showBookingServerError(
                    "Η ώρα κράτησης έχει ήδη περάσει. " +
                    "Πραγματοποιήστε νέα αναζήτηση."
                );

                return;
            }

            submitButton.disabled = true;

            try {
                // =================================
                // ΛΕΙΤΟΥΡΓΙΑ ΕΠΙΔΕΙΞΗΣ
                // =================================

                if (applicationMode === "demo") {
                    if (!isRoomAvailable(room, date, time)) {
                        showBookingServerError(
                            "Η αίθουσα δεν είναι διαθέσιμη."
                        );
                        return;
                    }

                    const demoCode = "DEMO-" +
                        Math.floor(
                            100000 + Math.random() * 900000
                        );

                    showConfirmation(
                        studentName,
                        studentEmail,
                        room,
                        date,
                        time,
                        demoCode,
                        true
                    );

                    return;
                }

                // =================================
                // ΠΡΑΓΜΑΤΙΚΗ ΚΡΑΤΗΣΗ ΜΕ API
                // =================================

                const bookingData = {
                    room: room.id,
                    date: date,
                    time: time,
                    name: studentName,
                    email: studentEmail
                };

                const result = await apiRequest(
                    API_BOOKINGS,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify(bookingData)
                    }
                );

                if (result.status !== 201) {
                    throw new Error(
                        "Δεν επιβεβαιώθηκε η κράτηση."
                    );
                }

                showConfirmation(
                    studentName,
                    studentEmail,
                    room,
                    date,
                    time,
                    result.data.code,
                    false
                );

            } catch (error) {

                // 400: Μη έγκυρα δεδομένα.
                // 409: Η αίθουσα είναι ήδη κρατημένη.
                if (
                    error.status === 400 ||
                    error.status === 409
                ) {
                    showBookingServerError(error.message);
                    return;
                }

                // Δεν υπάρχει API: λειτουργία επίδειξης.
                if (error.offline) {
                    activateDemoMode();

                    if (!isRoomAvailable(room, date, time)) {
                        showBookingServerError(
                            "Η αίθουσα δεν είναι διαθέσιμη."
                        );
                        return;
                    }

                    const demoCode = "DEMO-" +
                        Math.floor(
                            100000 + Math.random() * 900000
                        );

                    showConfirmation(
                        studentName,
                        studentEmail,
                        room,
                        date,
                        time,
                        demoCode,
                        true
                    );

                    return;
                }

                // Άλλα σφάλματα server.
                showBookingServerError(
                    error.message ||
                    "Η κράτηση δεν ολοκληρώθηκε."
                );

            } finally {
                submitButton.disabled = false;
            }
        }
    );
}

/* ========================================
   11. ΕΠΙΒΕΒΑΙΩΣΗ ΚΡΑΤΗΣΗΣ
======================================== */

function showConfirmation(
    studentName,
    studentEmail,
    room,
    date,
    time,
    bookingCode,
    isDemo
) {
    document.getElementById(
        "confirmation-code"
    ).textContent = bookingCode;

    document.getElementById(
        "confirmation-name"
    ).textContent = studentName;

    document.getElementById(
        "confirmation-email"
    ).textContent = studentEmail;

    document.getElementById(
        "confirmation-room"
    ).textContent = room.name;

    document.getElementById(
        "confirmation-date"
    ).textContent = formatDate(date);

    document.getElementById(
        "confirmation-time"
    ).textContent = `${time} – ${getEndTime(time)}`;

    const bookingContent = document.getElementById(
        "booking-content"
    );

    const successContent = document.getElementById(
        "booking-success"
    );

    const successTitle = document.getElementById(
        "success-title"
    );

    const successDescription = successContent.querySelector(
        "h2 + p"
    );

    const notice = successContent.querySelector(
        ".notice"
    );

    if (isDemo) {
        successTitle.textContent =
            "Η δοκιμαστική κράτηση ολοκληρώθηκε!";

        successDescription.textContent =
            "Η κράτηση πραγματοποιήθηκε μόνο " +
            "για σκοπούς επίδειξης.";

        notice.textContent =
            "Λειτουργία επίδειξης: Η κράτηση δεν " +
            "αποθηκεύτηκε σε βάση δεδομένων " +
            "και δεν αποστάλθηκε email.";

    } else {
        successTitle.textContent =
            "Η κράτησή σας επιβεβαιώθηκε!";

        successDescription.textContent =
            "Η κράτησή σας αποθηκεύτηκε " +
            "με επιτυχία στο σύστημα.";

        notice.textContent =
            "Η κράτηση αποθηκεύτηκε στη βάση δεδομένων. " +
            "Δεν αποστέλλεται email επιβεβαίωσης.";
    }

    bookingContent.hidden = true;
    successContent.hidden = false;

    // Μεταφορά εστίασης στην επιβεβαίωση.
    successContent.focus();
}

/* ========================================
   12. ΕΚΚΙΝΗΣΗ ΕΦΑΡΜΟΓΗΣ
======================================== */

document.addEventListener("DOMContentLoaded", function() {
    const currentPage = document.body.dataset.page;

    if (currentPage === "home") {
        initializeHomePage();
    }

    if (currentPage === "booking") {
        initializeBookingPage();
    }
});
