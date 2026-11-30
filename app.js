
"use strict";

/* ========================================
   1. ΕΙΚΟΝΙΚΑ ΔΕΔΟΜΕΝΑ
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
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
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

    return slot.getTime() > Date.now();
}

function isRoomAvailable(room, dateString, time) {

    if (!isValidDate(dateString) ||
        !isValidTime(time) ||
        !isFutureSlot(dateString, time)) {
        return false;
    }

    const date = new Date(`${dateString}T12:00:00`);
    const dayOfWeek = date.getDay();

    if (dayOfWeek === 0) {
        return false;
    }

    // Σενάριο χωρίς διαθέσιμες αίθουσες.
    if (time === "19:00") {
        return false;
    }

    return !room.unavailableHours.includes(time);
}

/* ========================================
   3. ΠΡΟΣΒΑΣΙΜΑ ΜΗΝΥΜΑΤΑ ΣΦΑΛΜΑΤΩΝ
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
    const clear = () => clearFieldError(field, errorElement);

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

    // Καθαρίζει προηγούμενα σφάλματα.
    summary.replaceChildren();

    const message = document.createElement("p");

    message.textContent =
        "Η αναζήτηση δεν ολοκληρώθηκε. " +
        messages.join(" ");

    summary.appendChild(message);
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
   4. ΔΗΜΙΟΥΡΓΙΑ HTML ΣΤΟΙΧΕΙΩΝ
======================================== */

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
   5. ΑΡΧΙΚΗ ΣΕΛΙΔΑ
======================================== */

function initializeHomePage() {

    const searchForm = document.getElementById("search-form");

    const dateInput = document.getElementById("search-date");
    const timeInput = document.getElementById("search-time");

    const dateError = document.getElementById("date-error");
    const timeError = document.getElementById("time-error");

    const resultsMessage = document.getElementById(
        "results-message"
    );

    const roomResults = document.getElementById(
        "room-results"
    );

    const resultsTitle = document.getElementById(
        "results-title"
    );

    dateInput.min = getToday();

    setupErrorClearing(dateInput, dateError);
    setupErrorClearing(timeInput, timeError);

    searchForm.addEventListener("submit", function(event) {

        event.preventDefault();

        const date = dateInput.value;
        const time = timeInput.value;

        clearFieldError(dateInput, dateError);
        clearFieldError(timeInput, timeError);
        clearSearchErrorSummary();

        roomResults.replaceChildren();

        let firstInvalidField = null;
        const errorMessages = [];

        // Έλεγχος ημερομηνίας.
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

        // Έλεγχος ώρας.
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

        } else if (isValidDate(date) &&
                   !isFutureSlot(date, time)) {

            const message =
                "Η επιλεγμένη ώρα έχει ήδη περάσει.";

            showFieldError(timeInput, timeError, message);
            errorMessages.push(message);

            firstInvalidField ??= timeInput;
        }

        // Αν υπάρχουν σφάλματα, εμφανίζονται
        // και μεταφέρεται η εστίαση στο πρώτο πεδίο.
        if (firstInvalidField) {

            showSearchErrorSummary(errorMessages);

            resultsMessage.textContent =
                "Διορθώστε τα πεδία της αναζήτησης.";

            firstInvalidField.focus();
            return;
        }

        // Εμφάνιση αποτελεσμάτων.
        displayRooms(
            date,
            time,
            roomResults,
            resultsMessage
        );

        // Ο χρήστης μεταφέρεται στον τίτλο αποτελεσμάτων.
        // Η επόμενη χρήση Tab οδηγεί στα αποτελέσματα.
        resultsTitle.focus();
    });
}

/* ========================================
   6. ΑΠΟΤΕΛΕΣΜΑΤΑ ΑΝΑΖΗΤΗΣΗΣ
======================================== */

function displayRooms(date, time, container, message) {

    container.replaceChildren();

    const availableRooms = rooms.filter(room =>
        isRoomAvailable(room, date, time)
    );

    // Καμία διαθέσιμη αίθουσα.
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

    // Εμφάνιση όλων των αιθουσών.
    rooms.forEach(function(room) {

        const available = isRoomAvailable(room, date, time);

        const card = createElement("article", "room-card");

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
   7. ΣΕΛΙΔΑ ΚΡΑΤΗΣΗΣ
======================================== */

function initializeBookingPage() {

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

    const room = rooms.find(item => item.id === roomId);

    if (!room || !date || !time) {
        unavailableContent.hidden = false;
        return;
    }

    if (!isRoomAvailable(room, date, time)) {

        unavailableMessage.textContent =
            "Η επιλεγμένη αίθουσα δεν είναι διαθέσιμη " +
            "για τη συγκεκριμένη ημερομηνία και ώρα. " +
            "Επιστρέψτε στην αναζήτηση για νέα επιλογή.";

        unavailableContent.hidden = false;
        return;
    }

    bookingContent.hidden = false;

    document.getElementById("selected-room").textContent =
        room.name;

    document.getElementById("selected-capacity").textContent =
        `${room.capacity} άτομα`;

    document.getElementById("selected-date").textContent =
        formatDate(date);

    document.getElementById("selected-time").textContent =
        `${time} – ${getEndTime(time)}`;

    initializeBookingForm(room, date, time);
}

/* ========================================
   8. ΦΟΡΜΑ ΚΡΑΤΗΣΗΣ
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

    setupErrorClearing(nameInput, nameError);
    setupErrorClearing(emailInput, emailError);

    bookingForm.addEventListener("submit", function(event) {

        event.preventDefault();

        const studentName = nameInput.value.trim();
        const studentEmail = emailInput.value.trim();

        clearFieldError(nameInput, nameError);
        clearFieldError(emailInput, emailError);

        let firstInvalidField = null;

        if (studentName === "") {

            showFieldError(
                nameInput,
                nameError,
                "Παρακαλώ συμπληρώστε το ονοματεπώνυμό σας."
            );

            firstInvalidField = nameInput;
        }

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

        if (!isRoomAvailable(room, date, time)) {

            document.getElementById(
                "booking-content"
            ).hidden = true;

            document.getElementById(
                "unavailable-message"
            ).textContent =
                "Η επιλεγμένη ώρα δεν είναι πλέον διαθέσιμη. " +
                "Παρακαλώ κάντε νέα αναζήτηση.";

            document.getElementById(
                "booking-unavailable"
            ).hidden = false;

            return;
        }

        showConfirmation(
            studentName,
            studentEmail,
            room,
            date,
            time
        );
    });
}

/* ========================================
   9. ΕΠΙΒΕΒΑΙΩΣΗ ΚΡΑΤΗΣΗΣ
======================================== */

function showConfirmation(studentName, studentEmail, room, date, time) {

    const bookingCode =
        "LIB-" + Math.floor(100000 + Math.random() * 900000);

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

    bookingContent.hidden = true;
    successContent.hidden = false;

    successContent.focus();
}

/* ========================================
   10. ΕΚΚΙΝΗΣΗ ΕΦΑΡΜΟΓΗΣ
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
