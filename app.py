import csv
import os
import re
from datetime import datetime
from flask import Flask, render_template, request, jsonify

app = Flask(__name__)

CSV_FILE = "participantes.csv"
CSV_HEADERS = ["nombre", "email", "telefono", "fecha_registro"]

# ── Crear CSV si no existe ──────────────────────────────────────────────────
def init_csv():
    if not os.path.exists(CSV_FILE):
        with open(CSV_FILE, "w", newline="", encoding="utf-8") as f:
            writer = csv.writer(f)
            writer.writerow(CSV_HEADERS)

# ── Validaciones del lado del servidor ─────────────────────────────────────
def validar_email(email):
    patron = r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$"
    return re.match(patron, email) is not None

def validar_telefono(telefono):
    limpio = re.sub(r"[\s\-\(\)\+]", "", telefono)
    return limpio.isdigit() and 7 <= len(limpio) <= 15

def sanitizar(texto):
    return texto.strip()[:200]

# ── Rutas ───────────────────────────────────────────────────────────────────
@app.route("/")
def index():
    return render_template("index.html")


@app.route("/participar", methods=["POST"])
def participar():
    # Soporte tanto JSON (XHR) como form clásico
    if request.is_json:
        data = request.get_json()
    else:
        data = request.form

    nombre   = sanitizar(data.get("nombre", ""))
    email    = sanitizar(data.get("email", ""))
    telefono = sanitizar(data.get("telefono", ""))

    # Validar campos
    errores = []
    if len(nombre) < 2:
        errores.append("El nombre debe tener al menos 2 caracteres.")
    if not validar_email(email):
        errores.append("El correo electrónico no es válido.")
    if not validar_telefono(telefono):
        errores.append("El teléfono debe tener entre 7 y 15 dígitos.")

    if errores:
        if request.is_json:
            return jsonify({"ok": False, "errores": errores}), 400
        return render_template("index.html", errores=errores,
                               nombre=nombre, email=email, telefono=telefono)

    # Verificar duplicado por email
    if os.path.exists(CSV_FILE):
        with open(CSV_FILE, "r", encoding="utf-8") as f:
            for row in csv.DictReader(f):
                if row.get("email", "").lower() == email.lower():
                    msg = "Este correo ya está registrado. ¡Mucha suerte!"
                    if request.is_json:
                        return jsonify({"ok": False, "errores": [msg]}), 409
                    return render_template("index.html", errores=[msg])

    # Guardar en CSV
    fecha = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with open(CSV_FILE, "a", newline="", encoding="utf-8") as f:
        csv.writer(f).writerow([nombre, email, telefono, fecha])

    if request.is_json:
        return jsonify({"ok": True,
                        "mensaje": "¡Registro exitoso! Te contactaremos pronto."})

    return render_template("index.html", exito=True, nombre=nombre)


# ── Admin: ver participantes (protegido con token básico) ───────────────────
@app.route("/admin/participantes")
def ver_participantes():
    token = request.args.get("token", "")
    # Cambia este token antes de poner en producción
    if token != "nacional2025":
        return "Acceso denegado.", 403

    participantes = []
    if os.path.exists(CSV_FILE):
        with open(CSV_FILE, "r", encoding="utf-8") as f:
            participantes = list(csv.DictReader(f))

    return render_template("admin.html", participantes=participantes)


if __name__ == "__main__":
    init_csv()
    print("=" * 50)
    print("  Atlético Nacional - Campaña de Entradas")
    print("  http://127.0.0.1:5000")
    print("=" * 50)
    app.run(debug=False, host="0.0.0.0", port=5000)
