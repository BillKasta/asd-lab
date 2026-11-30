
from flask import Flask, request, jsonify, send_from_directory
import sqlite3
import re
from datetime import datetime, date
from pathlib import Path

# ==========================================
# 1. ΡΥΘΜΙΣΕΙΣ ΕΦΑΡΜΟΓΗΣ
# ==========================================

BASE_DIR = Path(__file__).resolve().parent
DATABASE = BASE_DIR / "bookings.db"

app = Flask(__name__, static_folder=None)

# Μόνο αυτά τα αρχεία επιτρέπεται να σερβίρονται.
ALLOWED_FILES = {
    "index.html",
    "kratisi.html",
    "style.css",
    "app.js"
}

# ==========================================
# 2. ΔΕΔΟΜΕΝΑ ΑΙΘΟΥΣΩΝ
# ==========================================

ROOMS = [
    {
        "id": "A1",
        "name": "Αίθουσα Α1",
        "capacity": 4,
        "description": "Κατάλληλη για μικρές ομάδες.",
        "unavailableHours": ["11:00", "14:00"]
    },
    {
        "id": "A2",
        "name": "Αίθουσα Α2",
        "capacity": 6,
        "description": "Αίθουσα ομαδικής μελέτης.",
        "unavailableHours": ["10:00", "13:00", "16:00"]
    },
    {
        "id": "B1",
        "name": "Αίθουσα Β1",
        "capacity": 8,
        "description": "Μεγάλη αίθουσα για συνεργατική μελέτη.",
        "unavailableHours": ["09:00", "12:00", "15:00"]
    },
    {
        "id": "B2",
        "name": "Αίθουσα Β2",
        "capacity": 2,
        "description": "Ήσυχος χώρος ατομικής μελέτης.",
        "unavailableHours": ["10:00", "14:00", "17:00"]
    },
    {
        "id": "Γ1",
        "name": "Αίθουσα Γ1",
        "capacity": 2,
        "description": "Μελέτη με μουσική",
        "unavailableHours": ["10:00", "14:00", "17:00"]
    }
]

ROOM_BY_ID = {room["id"]: room for room in ROOMS}

VALID_HOURS = {
    f"{hour:02d}:00"
    for hour in range(9, 20)
}

EMAIL_PATTERN = re.compile(
    r"^[^@\s]+@[^@\s]+\.[^@\s]+$"
)

# ==========================================
# 3. ΣΥΝΔΕΣΗ ΜΕ SQLITE
# ==========================================

def get_connection():
    connection = sqlite3.connect(
        DATABASE,
        timeout=10
    )

    connection.row_factory = sqlite3.Row

    return connection


def initialize_database():

    with get_connection() as connection:

        connection.execute("""
            CREATE TABLE IF NOT EXISTS bookings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                room TEXT NOT NULL,
                date TEXT NOT NULL,
                time TEXT NOT NULL,
                name TEXT NOT NULL,
                email TEXT NOT NULL,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(room, date, time)
            )
        """)


# ==========================================
# 4. ΕΛΕΓΧΟΣ ΗΜΕΡΟΜΗΝΙΑΣ ΚΑΙ ΩΡΑΣ
# ==========================================

def validate_slot(date_text, time_text):

    if not isinstance(date_text, str):
        return "Η ημερομηνία είναι υποχρεωτική."

    if not isinstance(time_text, str):
        return "Η ώρα είναι υποχρεωτική."

    # Έλεγχος μορφής ημερομηνίας.
    if not re.fullmatch(
        r"\d{4}-\d{2}-\d{2}",
        date_text
    ):
        return "Η ημερομηνία πρέπει να έχει μορφή YYYY-MM-DD."

    try:
        selected_date = date.fromisoformat(date_text)
    except ValueError:
        return "Η ημερομηνία δεν είναι έγκυρη."

    if selected_date.isoformat() != date_text:
        return "Η ημερομηνία δεν είναι έγκυρη."

    # Έλεγχος ώρας.
    if time_text not in VALID_HOURS:
        return "Επιλέξτε ώρα από 09:00 έως 19:00."

    # Δεν επιτρέπονται παρελθοντικές κρατήσεις.
    selected_datetime = datetime.combine(
        selected_date,
        datetime.strptime(time_text, "%H:%M").time()
    )

    if selected_datetime <= datetime.now():
        return "Δεν μπορείτε να κάνετε κράτηση στο παρελθόν."

    return None


def room_is_available(room, date_text, time_text):

    selected_date = date.fromisoformat(date_text)

    # Η βιβλιοθήκη είναι κλειστή τις Κυριακές.
    if selected_date.weekday() == 6:
        return False

    # Στις 19:00 δεν υπάρχουν διαθέσιμες αίθουσες.
    if time_text == "19:00":
        return False

    # Έλεγχος προκαθορισμένων μη διαθέσιμων ωρών.
    if time_text in room["unavailableHours"]:
        return False

    return True


# ==========================================
# 5. ΣΕΡΒΙΡΙΣΜΑ ΑΡΧΕΙΩΝ
# ==========================================

@app.route("/")
def home():
    return send_from_directory(
        BASE_DIR,
        "index.html"
    )


@app.route("/<path:filename>")
def serve_file(filename):

    if filename not in ALLOWED_FILES:
        return jsonify({
            "error": "Το αρχείο δεν είναι διαθέσιμο."
        }), 404

    return send_from_directory(
        BASE_DIR,
        filename
    )


# ==========================================
# 6. GET /api/rooms
# ==========================================

@app.route("/api/rooms", methods=["GET"])
def get_rooms():

    date_text = request.args.get("date")
    time_text = request.args.get("time")

    error = validate_slot(date_text, time_text)

    if error:
        return jsonify({"error": error}), 400

    with get_connection() as connection:

        rows = connection.execute(
            """
            SELECT room
            FROM bookings
            WHERE date = ? AND time = ?
            """,
            (date_text, time_text)
        ).fetchall()

    booked_rooms = {
        row["room"] for row in rows
    }

    result = []

    for room in ROOMS:

        free = (
            room_is_available(room, date_text, time_text)
            and room["id"] not in booked_rooms
        )

        result.append({
            "id": room["id"],
            "name": room["name"],
            "capacity": room["capacity"],
            "description": room["description"],
            "unavailableHours": room["unavailableHours"],
            "free": free
        })

    return jsonify(result), 200


# ==========================================
# 7. GET /api/bookings
# ==========================================

@app.route("/api/bookings", methods=["GET"])
def get_bookings():

    with get_connection() as connection:

        rows = connection.execute("""
            SELECT id, room, date, time, name
            FROM bookings
            ORDER BY date, time, room
        """).fetchall()

    bookings = []

    for row in rows:

        bookings.append({
            "code": f"LIB-{row['id']:06d}",
            "room": row["room"],
            "date": row["date"],
            "time": row["time"],
            "name": row["name"]
        })

    # Τα email δεν επιστρέφονται.
    return jsonify(bookings), 200


# ==========================================
# 8. POST /api/bookings
# ==========================================

@app.route("/api/bookings", methods=["POST"])
def create_booking():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "error": "Πρέπει να στείλετε έγκυρο JSON."
        }), 400

    room_id = data.get("room")
    date_text = data.get("date")
    time_text = data.get("time")
    name = data.get("name")
    email = data.get("email")

    # Έλεγχος αίθουσας.
    if not isinstance(room_id, str) or room_id not in ROOM_BY_ID:
        return jsonify({
            "error": "Η αίθουσα δεν υπάρχει."
        }), 400

    room = ROOM_BY_ID[room_id]

    # Έλεγχος ημερομηνίας και ώρας.
    error = validate_slot(date_text, time_text)

    if error:
        return jsonify({"error": error}), 400

    # Έλεγχος ονοματεπωνύμου.
    if not isinstance(name, str) or not name.strip():
        return jsonify({
            "error": "Το ονοματεπώνυμο είναι υποχρεωτικό."
        }), 400

    name = name.strip()

    if len(name) > 100:
        return jsonify({
            "error": "Το ονοματεπώνυμο είναι πολύ μεγάλο."
        }), 400

    # Έλεγχος email.
    if not isinstance(email, str):
        return jsonify({
            "error": "Το email είναι υποχρεωτικό."
        }), 400

    email = email.strip()

    if (
        len(email) > 254
        or not EMAIL_PATTERN.fullmatch(email)
    ):
        return jsonify({
            "error": "Το email δεν είναι έγκυρο."
        }), 400

    # Έλεγχος προκαθορισμένης διαθεσιμότητας.
    if not room_is_available(room, date_text, time_text):
        return jsonify({
            "error": "Η αίθουσα δεν είναι διαθέσιμη αυτή την ώρα."
        }), 409

    # Αποθήκευση στη βάση.
    try:

        with get_connection() as connection:

            cursor = connection.execute(
                """
                INSERT INTO bookings
                    (room, date, time, name, email)
                VALUES (?, ?, ?, ?, ?)
                """,
                (
                    room_id,
                    date_text,
                    time_text,
                    name,
                    email
                )
            )

            booking_id = cursor.lastrowid

    except sqlite3.IntegrityError:

        # Το UNIQUE constraint αποτρέπει
        # διπλές κρατήσεις ακόμα και αν
        # δύο αιτήματα φτάσουν ταυτόχρονα.
        return jsonify({
            "error": "Η αίθουσα είναι ήδη κρατημένη."
        }), 409

    booking_code = f"LIB-{booking_id:06d}"

    return jsonify({
        "message": "Η κράτηση ολοκληρώθηκε με επιτυχία.",
        "code": booking_code,
        "room": room_id,
        "date": date_text,
        "time": time_text,
        "name": name
    }), 201


# ==========================================
# 9. ΕΚΚΙΝΗΣΗ SERVER
# ==========================================

if __name__ == "__main__":

    initialize_database()

    app.run(
        host="0.0.0.0",
        port=8000,
        debug=False
    )
