async function predictFood() {

    const imageInput = document.getElementById("imageInput");
    const imageFile = imageInput.files[0];

    if (!imageFile) {
        alert("Please upload a food image.");
        return;
    }

    // -------------------------
    // Show uploaded image
    // -------------------------
    const preview = document.getElementById("uploadedImage");
    preview.src = URL.createObjectURL(imageFile);
    preview.style.display = "block";

    // -------------------------
    // Loading Button
    // -------------------------
    const analyzeBtn = document.getElementById("analyzeBtn");
    analyzeBtn.disabled = true;
    analyzeBtn.innerHTML = "Analyzing...";

    // -------------------------
    // Create FormData
    // -------------------------
    const formData = new FormData();
    formData.append("image", imageFile);

    try {

        const response = await fetch("http://127.0.0.1:5000/predict", {
            method: "POST",
            body: formData
        });

        if (!response.ok) {
            throw new Error("Server Error");
        }

        const data = await response.json();

        console.log(data);

        // -------------------------
        // Display Prediction
        // -------------------------
        document.getElementById("foodName").textContent =
            data.food;

        document.getElementById("confidence").textContent =
            "Confidence: " + data.confidence + "%";

        document.getElementById("calories").textContent =
            "Calories: " + data.nutrition.calories + " kcal";

        document.getElementById("protein").textContent =
            "Protein: " + data.nutrition.protein_g + " g";

        document.getElementById("carbs").textContent =
            "Carbohydrates: " + data.nutrition.carbs_g + " g";

        document.getElementById("fat").textContent =
            "Fat: " + data.nutrition.fat_g + " g";

        // Show result section
        const resultSection = document.getElementById("resultSection");
        if (resultSection) {
            resultSection.style.display = "block";
        }

    } catch (error) {

        console.error(error);

        alert("Prediction failed.\nPlease check if the Flask server is running.");

    } finally {

        analyzeBtn.disabled = false;
        analyzeBtn.innerHTML = "Analyze Food";

    }
}