// =========================================================
// NutriScanAI Authentication Frontend
// Login + Signup + UX validation
// Connected with Flask API
// =========================================================

document.addEventListener("DOMContentLoaded", () => {

    /* ==============================
       Password Show / Hide
    ============================== */

    document.querySelectorAll(".pw-toggle, .input-icon-btn")
    .forEach(button => {

        button.addEventListener("click", () => {

            const input = button.parentElement.querySelector("input");

            if (!input) return;

            if (input.type === "password") {
                input.type = "text";
                button.textContent = "Hide";
            } else {
                input.type = "password";
                button.textContent = "👁";
            }

        });

    });


    /* ==============================
       Email Validation
    ============================== */

    function validEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }


    /* ==============================
       Signup Password Strength
    ============================== */

    const password = document.getElementById("password");
    const strengthMeter = document.getElementById("strengthMeter");
    const strengthLabel = document.getElementById("strengthLabel");

    if (password) {

        password.addEventListener("input", () => {

            let score = 0;
            let value = password.value;

            if (value.length >= 8) score++;
            if (/[A-Z]/.test(value)) score++;
            if (/[0-9]/.test(value)) score++;
            if (/[^A-Za-z0-9]/.test(value)) score++;

            if (strengthMeter) {

                strengthMeter.className = "strength-meter";

                if (score <= 1) {
                    strengthMeter.classList.add("weak");
                    strengthLabel.textContent = "Weak password";
                } else if (score <= 3) {
                    strengthMeter.classList.add("medium");
                    strengthLabel.textContent = "Medium password";
                } else {
                    strengthMeter.classList.add("strong");
                    strengthLabel.textContent = "Strong password";
                }

            }

        });

    }


    /* ==============================
       Signup Form
    ============================== */

    const signupForm = document.getElementById("signupForm");

    if (signupForm) {

        signupForm.addEventListener("submit", async (e) => {

            e.preventDefault();

            const name = document.getElementById("fullName").value.trim();
            const email = document.getElementById("email").value.trim();
            const pass = document.getElementById("password").value;
            const confirm = document.getElementById("confirmPassword").value;

            if (!name) {
                alert("Enter your name");
                return;
            }

            if (!validEmail(email)) {
                alert("Enter valid email");
                return;
            }

            if (pass.length < 8) {
                alert("Password must contain 8 characters");
                return;
            }

            if (pass !== confirm) {
                alert("Passwords do not match");
                return;
            }

            const terms = document.getElementById("terms");

            if (!terms.checked) {
                alert("Accept terms and conditions");
                return;
            }

            const button = signupForm.querySelector(".auth-submit");
            button.disabled = true;

            try {

                // NOTE: this should almost certainly point at your
                // /signup endpoint, not /login. Update the URL below
                // once you confirm your Flask route name.
                const response = await fetch("http://127.0.0.1:5000/signup", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        name: name,
                        email: email,
                        password: pass   // <-- was `password` (the input element) before, now the actual string value
                    })
                });

                const result = await response.json();

                if (result.success) {

                    localStorage.setItem("nutriscanUser", JSON.stringify(result.user));

                    document.getElementById("successOverlay").classList.add("show");

                    setTimeout(() => {
                        window.location.href = "index.html";
                    }, 1500);

                } else {
                    alert(result.message);
                }

            } catch (error) {
                console.log(error);
                alert("Server not running");
            }

            button.disabled = false;

        });

    }


    /* ==============================
       Login Form
    ============================== */

    const loginForm = document.getElementById("loginForm");

    if (loginForm) {

        loginForm.addEventListener("submit", async (e) => {

            e.preventDefault();

            const email = document.getElementById("loginEmail").value;
            const pass = document.getElementById("loginPassword").value;

            if (!validEmail(email)) {
                alert("Enter valid email");
                return;
            }

            const button = loginForm.querySelector(".auth-submit");
            button.disabled = true;

            try {

                console.log("LOGIN STARTED", email);

                const response = await fetch("http://127.0.0.1:5000/login", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        email: email,
                        password: pass
                    })
                });

                console.log("RESPONSE RECEIVED", response.status);

                const result = await response.json();

                console.log("SERVER RESPONSE:", result);

                if (result.success) {

                    console.log("LOGIN SUCCESSFUL");

                    localStorage.setItem("nutriscanUser", JSON.stringify(result.user));

                    document.getElementById("successOverlay").classList.add("show");

                    setTimeout(() => {
                        window.location.href = "index.html";
                    }, 1500);

                } else {
                    console.log("LOGIN FAILED");
                    alert(result.message);
                }

            } catch (error) {
                console.log("LOGIN ERROR:", error);
                alert("Cannot connect to server");
            }

            button.disabled = false;

        });

    }


    /* ==============================
       Ripple Effect
       (moved OUT of the login submit handler —
       it belongs at the top level, registered once)
    ============================== */

    document.addEventListener("click", (e) => {

        const target = e.target.closest(".ripple");

        if (!target) return;

        const circle = document.createElement("span");
        circle.className = "ripple-circle";

        const rect = target.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);

        circle.style.width = size + "px";
        circle.style.height = size + "px";
        circle.style.left = (e.clientX - rect.left - size / 2) + "px";
        circle.style.top = (e.clientY - rect.top - size / 2) + "px";

        target.appendChild(circle);

        setTimeout(() => {
            circle.remove();
        }, 600);

    });

});