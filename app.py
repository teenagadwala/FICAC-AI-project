from flask import Flask, request, jsonify
from flask_cors import CORS
import tensorflow as tf
from PIL import Image
import numpy as np

from supabase_config import supabase
from database.load_nutrition import get_nutrition
from utils import preprocess_image

app = Flask(__name__)
CORS(app)
app.secret_key = "nutriscan_secret_key"

# ===========================
# Load trained model
# ===========================

model = tf.keras.models.load_model(
    "model/food_classifier.keras"
)
print("\n================ MODEL CHECK ================")
print("Input shape:", model.input_shape)
print("Output shape:", model.output_shape)
print("Input dtype:", model.inputs[0].dtype)

print("\nModel config:")
print(model.layers[0].get_config())

print("=============================================\n")

# ===========================
# Classes
# ===========================

classes = [
    "apple_pie",
    "french_fries",
    "fried_rice",
    "hamburger",
    "hot_dog",
    "ice_cream",
    "lasagna",
    "pizza",
    "samosa",
    "sushi"
]

# ===========================
# Home Route
# ===========================

@app.route("/")
def home():

    return jsonify({
        "message": "NutriScanAI API Running"
    })


# ===========================
# Prediction Route
# ===========================
@app.route("/predict", methods=["POST"])
def predict():

    try:

        print("\n========== NEW REQUEST ==========")

        # Check if image was uploaded
        if "image" not in request.files:

            return jsonify({
                "success": False,
                "error": "No image uploaded"
            })

        # Get uploaded image
        file = request.files["image"]

        print("Image:", file.filename)

        # Open image
        image = Image.open(file).convert("RGB")

        # Preprocess image
        processed = preprocess_image(image)

        print("Processed image shape:", processed.shape)

        # ===========================
        # MODEL PREDICTION
        # ===========================

        prediction = model.predict(
            processed,
            verbose=0
        )

        probs = prediction[0]

        # ===========================
        # DEBUG PREDICTIONS
        # ===========================

        print("\n========== PREDICTION DEBUG ==========")

        for i, prob in enumerate(probs):

            print(
                f"{i}: {classes[i]:15s} -> "
                f"{prob:.6f} ({prob * 100:.2f}%)"
            )

        print("--------------------------------------")

        print(
            "Probability sum:",
            np.sum(probs)
        )

        print(
            "Maximum:",
            np.max(probs)
        )

        print(
            "Predicted index:",
            np.argmax(probs)
        )

        print(
            "Predicted food:",
            classes[np.argmax(probs)]
        )

        print("======================================\n")

        # ===========================
        # GET PREDICTED FOOD
        # ===========================

        index = int(np.argmax(probs))

        food = classes[index]

        # ===========================
        # CONFIDENCE
        # ===========================

        confidence = float(probs[index]) * 100

        print("Food:", food)
        print("Confidence:", confidence)

        # ===========================
        # GET NUTRITION
        # ===========================

        nutrition = get_nutrition(food)

        print("Nutrition:", nutrition)

        # ===========================
        # RETURN RESPONSE
        # ===========================

        return jsonify({

            "success": True,

            "food": food,

            "confidence": round(
                confidence,
                2
            ),

            "nutrition": nutrition

        })

    except Exception as e:

        print("ERROR:", e)

        return jsonify({

            "success": False,

            "error": str(e)

        })

# ===========================
# Signup Route
# ===========================

@app.route("/signup", methods=["POST"])
def signup():

    try:

        data = request.json

        name = data["name"]
        email = data["email"]
        password = data["password"]

        # Check if user already exists
        existing = (
            supabase
            .table("users")
            .select("*")
            .eq("email", email)
            .execute()
        )

        if existing.data:

            return jsonify({

                "success": False,
                "message": "Email already exists"

            })

        # Insert new user
        response = (
            supabase
            .table("users")
            .insert({
                "name": name,
                "email": email,
                "password": password
            })
            .execute()
        )

        return jsonify({

            "success": True,
            "message": "Account created successfully",
            "user": response.data[0]

        })

    except Exception as e:

        print("SIGNUP ERROR:", e)

        return jsonify({

            "success": False,
            "message": str(e)

        })


# ===========================
# Login Route
# ===========================

@app.route("/login", methods=["POST"])
def login():

    try:

        data = request.json

        email = data["email"]
        password = data["password"]

        response = (
            supabase
            .table("users")
            .select("*")
            .eq("email", email)
            .eq("password", password)
            .execute()
        )

        if response.data:

            user = response.data[0]

            return jsonify({

                "success": True,
                "message": "Login successful",

                "user": {

                    "id": user["id"],
                    "name": user["name"],
                    "email": user["email"]

                }

            })

        return jsonify({

            "success": False,
            "message": "Invalid email or password"

        })

    except Exception as e:

        print("LOGIN ERROR:", e)

        return jsonify({

            "success": False,
            "message": str(e)

        })


# ===========================
# Run Flask
# ===========================

if __name__ == "__main__":

    app.run(
        host="0.0.0.0",
        port=5000,
        debug=True
    )