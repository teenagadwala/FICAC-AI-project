# FICAC-AI-project
FICAC is an AI-powered application that identifies food items from images and estimates their calorie content using image classification and machine learning techniques.
# NutriScanAI

**AI-Based Food Image Classification and Nutrition Analysis**

NutriScanAI is a web-based food recognition project that uses a deep-learning image classifier to identify a food item from an uploaded photograph and return nutrition information associated with the predicted category. The application combines a browser-based interface, a Flask API, a TensorFlow/Keras model, image preprocessing, a CSV nutrition lookup, and Supabase-backed signup/login routes.

> **Project scope:** The model included in this repository is configured for **10 food categories**. The project should not be described as supporting all 101 Food-101 categories or thousands of foods unless the model and dataset are expanded and evaluated accordingly.

---

## Table of contents

- [Overview](#overview)
- [What the application does](#what-the-application-does)
- [Features](#features)
- [How it works](#how-it-works)
- [System architecture](#system-architecture)
- [Technology stack](#technology-stack)
- [Supported food categories](#supported-food-categories)
- [Repository structure](#repository-structure)
- [Requirements](#requirements)
- [Setup and installation](#setup-and-installation)
- [Running the application](#running-the-application)
- [API documentation](#api-documentation)
- [Model training](#model-training)
- [Nutrition data](#nutrition-data)
- [Supabase configuration](#supabase-configuration)
- [Troubleshooting](#troubleshooting)
- [Current limitations and important notes](#current-limitations-and-important-notes)
- [Possible future improvements](#possible-future-improvements)
- [References](#references)
- [Author](#author)

---

## Overview

Manually identifying food and looking up its nutritional values can be time-consuming. NutriScanAI explores a simpler workflow: the user uploads a food image, the trained model predicts its food category, and the application retrieves the corresponding nutrition record.

The current prediction pipeline is:

1. The user selects a food image in the web interface.
2. JavaScript sends the image to the Flask backend as multipart form data.
3. Flask opens the image and converts it to RGB.
4. The preprocessing utility resizes it to **224 × 224 pixels** and converts it into a NumPy batch.
5. The saved Keras model predicts probabilities for the supported food categories.
6. The application selects the category with the highest probability.
7. The highest probability is converted into a confidence percentage.
8. The predicted category is looked up in `database/nutrition.csv`.
9. The API returns the predicted food, confidence, and available nutrition values as JSON.
10. The frontend displays the result.

The project also contains signup and login pages connected to Flask routes that read and write user records through Supabase.

## What the application does

### Food image analysis

A user uploads an image of a food item. The browser previews the selected image and submits it to the `/predict` endpoint. The backend runs inference using the saved TensorFlow/Keras model.

### Nutrition lookup

After classification, the predicted food label is matched against the `food` column in the nutrition CSV. The current nutrition fields are:

- Calories (kcal)
- Protein (g)
- Carbohydrates (g)
- Fat (g)

These values are retrieved by food category. They are **not calculated from the actual weight or portion size visible in the photograph**.

### User registration and login

The Flask application includes:
- `POST /signup` to check whether an email already exists and insert a user record.
- `POST /login` to check the supplied email and password against a user record.

The frontend's `auth.js` performs basic client-side checks such as email format, password length, password confirmation, and terms acceptance.

---

## Features

| Feature | Description |
|---|---|
| Food image upload | Select a food image through the web interface. |
| Image preview | Preview the selected image before analysis. |
| Deep-learning classification | Predict one of the 10 configured food categories. |
| Confidence score | Display the model's top predicted probability as a percentage. |
| Nutrition lookup | Retrieve calories, protein, carbohydrates, and fat from the CSV dataset. |
| Flask API | Connect the frontend to the machine-learning model through HTTP endpoints. |
| Signup and login | Provide basic user registration and login routes using Supabase database queries. |
| Responsive web pages | HTML and CSS pages provide the application's user interface. |

The repository also contains a dashboard implementation. Its data layer expects a Supabase `food_scans` table and its own Supabase browser configuration. That dashboard should be treated as a separate/incomplete integration until its configuration and data-writing flow are connected to the Flask prediction process.

---

## How it works

### 1. Image upload

The frontend JavaScript reads the selected file from the image input and creates a `FormData` object:

```javascript
const formData = new FormData();
formData.append("image", imageFile);
```

It sends the request to:

```text
POST http://127.0.0.1:5000/predict
```

### 2. Image preprocessing

The `preprocess_image()` function in `utils.py`:

- Resizes the image to 224 × 224.
- Converts the image to a NumPy array.
- Converts the array to `float32`.
- Adds a batch dimension so the model receives an input shaped like `(1, 224, 224, 3)`.

### 3. Model inference

`app.py` loads:

```text
model/food_classifier.keras
```

The model returns a probability for each output class. The application uses `argmax` to select the class with the largest probability.

### 4. Nutrition retrieval

The `get_nutrition()` function in `database/load_nutrition.py` searches `database/nutrition.csv` for the predicted food label. If a matching row exists, it returns the nutrition fields.

### 5. Result display

The backend returns JSON. The frontend reads the response and updates the food name, confidence, calories, protein, carbohydrates, and fat on the page.

---

## System architecture

```text
                   USER
                    |
                    v
          HTML / CSS / JavaScript
                    |
             Select food image
                    |
                    v
          JavaScript FormData request
                    |
                    v
             Flask application
               POST /predict
                    |
                    v
             Open image as RGB
                    |
                    v
       Resize to 224 x 224 and batch
                    |
                    v
       TensorFlow / Keras classifier
          food_classifier.keras
                    |
                    v
          Class probabilities
                    |
             Select highest score
                    |
                    v
       Predicted label + confidence
                    |
                    v
          Nutrition CSV lookup
                    |
                    v
       Calories / Protein / Carbs / Fat
                    |
                    v
           JSON response to browser
                    |
                    v
             Display result
```

The authentication flow is separate:

```text
Signup / Login page
        |
        v
    auth.js
        |
        v
 Flask /signup or /login
        |
        v
 Supabase users table
```

---

## Technology stack

### Machine learning and computer vision

- **Python** — model training and backend implementation.
- **TensorFlow / Keras** — model construction, training, saving, and inference.
- **EfficientNetB0** — pretrained convolutional neural network used for transfer learning in `model/train.py`.
- **NumPy** — image arrays and prediction probability processing.
- **Pillow (PIL)** — image loading, RGB conversion, and resizing.
- **Matplotlib** — training accuracy and loss plots.

### Backend

- **Flask** — HTTP API and application routes.
- **Flask-CORS** — permits browser requests to the Flask API from a separately served frontend.
- **Supabase Python client** — database access for signup and login.

### Frontend

- **HTML5** — page structure.
- **CSS3** — layout and styling.
- **JavaScript** — image upload, API calls, form validation, and result rendering.

### Data

- **Food-101** — source dataset referenced by the dataset preparation script.
- **CSV** — nutrition lookup records.
- **Supabase** — user records for authentication routes.

---

## Supported food categories

The current backend class list and `model/labels.txt` contain these 10 categories:

1. Apple pie (`apple_pie`)
2. French fries (`french_fries`)
3. Fried rice (`fried_rice`)
4. Hamburger (`hamburger`)
5. Hot dog (`hot_dog`)
6. Ice cream (`ice_cream`)
7. Lasagna (`lasagna`)
8. Pizza (`pizza`)
9. Samosa (`samosa`)
10. Sushi (`sushi`)

The model can only classify categories represented in its trained output layer. An image of a food outside these categories may still be assigned to one of the available classes; the application does not currently implement an “unknown food” rejection mechanism.

---

## Repository structure

```text
FICACE/
│
├── app.py                     # Flask API, model loading, prediction, signup and login
├── app.js                     # Frontend image upload and prediction result rendering
├── auth.js                    # Signup/login form validation and API calls
├── auth.css                   # Authentication page styles
├── dashboard.html             # Dashboard interface
├── dashboard.js              # Dashboard calculations, charts, cache and Supabase queries
├── index.html                 # Main food analysis page
├── landing.html               # Landing page
├── landing.js                 # Landing page interactions
├── about.html                 # About page
├── features.html              # Features page
├── contact.html               # Contact page
├── login.html                 # Login page
├── signup.html                # Signup page
├── logout.html                # Logout-related page
│
├── model/
│   ├── food_classifier.keras  # Saved trained Keras model
│   ├── labels.txt             # Model class labels
│   └── train.py               # EfficientNetB0 training and fine-tuning script
│
├── database/
│   ├── nutrition.csv          # Nutrition values for supported food labels
│   └── load_nutrition.py      # Nutrition CSV loading and lookup function
│
├── utils.py                   # Image preprocessing utility
├── create_dataset.py          # Selects a subset of Food-101 images for training
├── supabase_config.py         # Supabase client configuration
├── test_supabase.py           # Basic Supabase connectivity/query test
├── nutrition_data.json        # Additional nutrition data file
├── requirements.txt           # Main project dependency list
└── README.md                  # Project documentation
```

The `dataset/` directory used by the training script is not included in this project archive. It must be prepared separately if you want to retrain the model.

---

## Requirements

- Python 3.10 or 3.11 is recommended for this dependency set.
- pip
- A modern web browser
- Internet access for installing Python packages and using the configured Supabase project
- The saved model file at `model/food_classifier.keras`

The repository's current `requirements.txt` contains:

```text
flask==3.0.3
flask-cors==4.0.1
tensorflow==2.16.1
numpy==1.26.4
pillow==10.3.0
opencv-python==4.10.0.84
```

The inspected source code also imports packages that are not listed in that file. Install the additional packages below for the current backend and training utilities:

```bash
pip install supabase pandas matplotlib
```

If you use the training script, TensorFlow and Matplotlib are required. If you use the nutrition lookup and Supabase routes, Pandas and the Supabase Python client are required.

---

## Setup and installation

### 1. Get the project

Clone your repository:

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd FICACE
```

Or extract the project ZIP and open a terminal inside the `FICACE` directory.

### 2. Create a virtual environment

**Windows:**

```bash
python -m venv venv
venv\Scripts\activate
```

**macOS / Linux:**

```bash
python3 -m venv venv
source venv/bin/activate
```

### 3. Install dependencies

```bash
python -m pip install --upgrade pip
pip install -r requirements.txt
pip install supabase pandas matplotlib
```

If TensorFlow installation fails, check that your Python version and operating system are compatible with the TensorFlow release specified in `requirements.txt`.

### 4. Check the project files

Before starting Flask, confirm these files exist:

```text
model/food_classifier.keras
model/labels.txt
database/nutrition.csv
```

The model is loaded using a relative path from the project root. Run the Flask application from the `FICACE` directory so that the model and nutrition CSV paths resolve correctly.

### 5. Configure Supabase

Follow the [Supabase configuration](#supabase-configuration) section before testing signup or login.

---

## Running the application

### 1. Start the Flask backend

From the project root, with the virtual environment activated:

```bash
python app.py
```

The Flask development server is configured to listen on:

```text
http://127.0.0.1:5000
```

The root endpoint can be checked in a browser:

```text
http://127.0.0.1:5000/
```

Expected response:

```json
{
  "message": "NutriScanAI API Running"
}
```

### 2. Serve the frontend

Do not rely on opening the HTML file directly if the browser blocks requests or handles local files differently. Serve the project pages using a local static server, such as the VS Code **Live Server** extension.

Open the relevant page through that server. The frontend prediction code currently calls:

```text
http://127.0.0.1:5000/predict
```

If your Flask backend runs on another host or port, update the fetch URL in `app.js` and the authentication URLs in `auth.js`.

### 3. Analyze a food image

1. Open the food analysis page.
2. Select an image of one of the supported food categories.
3. Check the image preview.
4. Select **Analyze Food**.
5. Wait for the API response.
6. Review the predicted category, confidence, and available nutrition values.

---

## API documentation

### `GET /`

Health-check style route confirming that the Flask application is running.

**Example response:**

```json
{
  "message": "NutriScanAI API Running"
}
```

### `POST /predict`

Predicts a food category from an uploaded image and looks up its nutrition information.

**Request content type:**

```text
multipart/form-data
```

**Required form field:**

| Field | Type | Description |
|---|---|---|
| `image` | File | Image of the food to classify. |

**Example using cURL:**

```bash
curl -X POST http://127.0.0.1:5000/predict \
  -F "image=@path/to/food-image.jpg"
```

**Successful response shape:**

```json
{
  "success": true,
  "food": "pizza",
  "confidence": 92.45,
  "nutrition": {
    "calories": 266,
    "protein_g": 11.0,
    "carbs_g": 33.0,
    "fat_g": 10.0
  }
}
```

The values above illustrate the response structure and the pizza row in the included CSV; the confidence value is an example, not a guaranteed prediction.

**Missing image response:**

```json
{
  "success": false,
  "error": "No image uploaded"
}
```

**Note:** If the predicted food has no matching CSV row, `get_nutrition()` returns `None`. The current frontend expects a nutrition object, so an unmatched nutrition record may cause the result-rendering code to fail. Add a null check in the frontend/backend before treating this case as fully handled.

### `POST /signup`

Creates a user record after checking whether the email already exists.

**Request content type:** `application/json`

```json
{
  "name": "Example User",
  "email": "user@example.com",
  "password": "your-password"
}
```

The route returns a success message and the inserted user record when the operation succeeds, or an error message when it fails.

### `POST /login`

Checks whether a matching email and password record exists.

**Request content type:** `application/json`

```json
{
  "email": "user@example.com",
  "password": "your-password"
}
```

On success, the route returns the user's ID, name, and email. Otherwise, it returns an invalid-credentials response.

---

## Model training

The training script is located at:

```text
model/train.py
```

It uses **EfficientNetB0** with ImageNet pretrained weights and a two-stage transfer-learning process.

### Dataset preparation

`create_dataset.py` copies up to 300 images per selected category from a local Food-101 dataset directory into:

```text
model/dataset/
```

The selected categories are the same 10 categories listed in the supported food categories section.

The script currently contains machine-specific Windows paths. Update the `source` and `destination` variables before running it on another computer.

Expected training directory layout:

```text
model/
└── dataset/
    ├── apple_pie/
    ├── french_fries/
    ├── fried_rice/
    ├── hamburger/
    ├── hot_dog/
    ├── ice_cream/
    ├── lasagna/
    ├── pizza/
    ├── samosa/
    └── sushi/
```

Each category folder should contain its corresponding image files.

### Training configuration

The current script defines:

| Parameter | Value |
|---|---:|
| Input image size | 224 × 224 |
| Batch size | 16 |
| Stage 1 maximum epochs | 15 |
| Stage 2 maximum additional epochs | 40 |
| Random seed | 42 |
| Backbone | EfficientNetB0 |
| Output activation | Softmax |
| Loss | Sparse categorical cross-entropy |
| Stage 1 optimizer | Adam, learning rate 0.0005 |
| Stage 2 optimizer | Adam, learning rate 0.00001 |

### Training stages

**Stage 1 — Train the classification head**

- Load EfficientNetB0 with ImageNet weights.
- Freeze the pretrained base model.
- Apply data augmentation.
- Add global average pooling, batch normalization, a 256-unit ReLU dense layer, dropout, and a softmax output layer.
- Train the new classification layers.

**Stage 2 — Fine-tune selected backbone layers**

- Unfreeze the EfficientNetB0 model.
- Keep most earlier layers frozen.
- Allow the last 50 layers to be trainable, except batch-normalization layers, which remain frozen.
- Recompile with a lower learning rate.
- Continue training.

### Training callbacks

The script uses:

- `ModelCheckpoint` to save the best model based on validation accuracy.
- `EarlyStopping` to stop training when validation loss stops improving and restore the best weights.
- `ReduceLROnPlateau` to reduce the learning rate when validation loss plateaus.

The model is saved to:

```text
model/food_classifier.keras
```

The class names are written to:

```text
model/labels.txt
```

The script also plots training/validation accuracy and loss and evaluates the saved model on the validation dataset.

### Run training

After preparing the dataset and updating the local paths in `model/train.py`, run:

```bash
python model/train.py
```

Training can take significant time and requires sufficient memory and processing resources.

---

## Nutrition data

The nutrition lookup file is:

```text
database/nutrition.csv
```

It has the following columns:

| Column | Meaning |
|---|---|
| `food` | Food class label used by the classifier |
| `calories` | Calorie value stored for the food category |
| `protein_g` | Protein in grams |
| `carbs_g` | Carbohydrates in grams |
| `fat_g` | Fat in grams |

The lookup function in `database/load_nutrition.py` finds the row whose `food` value matches the model's predicted label.

**Important:** The CSV values are category-level reference values. The current application does not detect serving size, food weight, ingredients, cooking method, or the exact contents of a mixed plate. Do not interpret the returned values as a personalized dietary assessment or a precise measurement of the uploaded meal.

---

## Supabase configuration

The backend Supabase client is initialized in:

```text
supabase_config.py
```

The Flask signup and login routes expect a Supabase table named:

```text
users
```

The code reads and writes the fields `name`, `email`, and `password`, and expects an `id` field to be available for a user record.

Before using authentication:

1. Create or select a Supabase project.
2. Create the required `users` table and fields.
3. Configure the Supabase project URL and an appropriate key.
4. Apply suitable database access policies.
5. Test the connection using `test_supabase.py`.

### Security warning

The current implementation stores and compares passwords as plain text in the `users` table. This is **not safe for production**. Do not deploy the current authentication implementation with real user passwords.

Before production use:
- Use Supabase Auth or a secure password-hashing approach.
- Never expose a Supabase service-role key in frontend code or a public repository.
- Keep secrets in environment variables rather than committing them.
- Configure Row Level Security and least-privilege database policies.
- Avoid returning password fields in API responses.
- Add server-side input validation, rate limiting, and secure session/token handling.

The repository also contains a browser dashboard script with placeholder Supabase URL/key values (`YOUR_PROJECT` and `YOUR_SUPABASE_ANON_KEY`). That configuration must be completed separately before the dashboard can connect to Supabase.

---

## Troubleshooting

| Problem | Likely cause | What to check |
|---|---|---|
| `ModuleNotFoundError` | A Python dependency is missing. | Activate the virtual environment and install the packages listed in the setup section. |
| Model file not found | Flask was started from the wrong directory or the model file is missing. | Run `python app.py` from the project root and confirm `model/food_classifier.keras` exists. |
| Nutrition CSV not found | The relative CSV path cannot be resolved. | Run Flask from the project root and confirm `database/nutrition.csv` exists. |
| Browser cannot connect to Flask | Backend is not running or the URL is incorrect. | Start `python app.py` and check the fetch URL in the JavaScript file. |
| CORS error | Frontend and backend are served from different origins and CORS is not configured as expected. | Confirm Flask-CORS is installed and the backend is running. |
| Wrong food prediction | The image may be unclear, outside the supported classes, or different from the training examples. | Try a clear image of one food item from the supported categories. |
| Nutrition values are missing | The predicted label has no matching CSV row. | Check that the model label and `food` column use exactly the same spelling. |
| Signup/login fails | Supabase credentials, table schema, policies, or network access may be incorrect. | Check Supabase configuration and backend terminal errors. |
| Dashboard has no data | The dashboard expects a configured `food_scans` table and scan records. | Configure the dashboard's Supabase client and implement the scan-history write flow. |

---

## Current limitations and important notes

The following points are based on the source code in this repository:

1. **Ten output classes:** `app.py` and `model/labels.txt` define 10 supported categories.
2. **No portion-size estimation:** Nutrition values are looked up by category; the system does not estimate food weight or serving size from the image.
3. **No scan-history persistence in the prediction route:** `/predict` returns a prediction but does not insert a scan record into a `food_scans` table.
4. **Dashboard integration needs configuration:** `dashboard.js` contains placeholder Supabase browser credentials and expects a `food_scans` table.
5. **Authentication needs hardening:** The current Flask routes store and compare plain-text passwords. This is suitable only as an experimental implementation, not for real accounts.
6. **Training paths are machine-specific:** `model/train.py` and `create_dataset.py` contain local Windows paths that must be changed on another machine.
7. **Training dataset is separate:** The prepared `model/dataset/` folder is not present in the supplied project archive.
8. **Dependency list is incomplete:** The current code also imports `supabase`, `pandas`, and (for training) `matplotlib`, which are not included in the existing `requirements.txt`.
9. **Prediction confidence is not a guarantee:** The displayed confidence is the model's highest softmax probability; it should not be interpreted as a calibrated probability of correctness.
10. **Development server:** `app.py` runs Flask with `debug=True`. Use a production WSGI server and production-safe configuration before deployment.
11. **Image handling:** The current API does not define upload-size limits or comprehensive file validation. Add these controls before exposing it publicly.
12. **Additional frontend pages:** Some pages describe capabilities or statistics that are not implemented by the current prediction backend. Treat marketing-page claims as interface content unless they are verified by working code and measured results.

---

## Possible future improvements

- Expand the classifier to more food categories and evaluate it on a held-out test set.
- Add top-k predictions and a low-confidence/unknown-food response.
- Add portion-size estimation using image geometry, depth information, or a separate estimation model.
- Use serving-size-aware nutrition data rather than one fixed record per food category.
- Add scan-history storage linked to authenticated users.
- Connect the dashboard to real prediction records and validate its charts against stored data.
- Replace custom plain-text password handling with Supabase Auth.
- Move credentials and configuration into environment variables.
- Add image validation, file-size limits, structured logging, and API error handling.
- Add automated tests for preprocessing, prediction responses, nutrition lookup, and authentication.
- Deploy the frontend and backend with environment-specific configuration and a production server.

---

## References

- Bossard, L., Guillaumin, M., & Van Gool, L. (2014). *Food-101 – Mining Discriminative Components with Random Forests*. European Conference on Computer Vision (ECCV).
- Tan, M., & Le, Q. V. (2019). *EfficientNet: Rethinking Model Scaling for Convolutional Neural Networks*.
- [TensorFlow documentation](https://www.tensorflow.org/)
- [Keras documentation](https://keras.io/)
- [Flask documentation](https://flask.palletsprojects.com/)
- [Supabase documentation](https://supabase.com/docs)
- [Food-101 dataset](https://data.vision.ee.ethz.ch/cvl/datasets_extra/food-101/)

---

## Author

**Gadwala Teena Padma Latha**  
Computer Science and Engineering

**Project:** NutriScanAI — AI-Based Food Image Classification and Nutrition Analysis

---

## Project status

**Status:** Experimental implementation

The repository contains the core food-image prediction flow, a saved classification model, a nutrition lookup dataset, a Flask backend, frontend pages, and initial Supabase-based authentication/dashboard code. Some integrations and security improvements described in the limitations section are required before production deployment.

