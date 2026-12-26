// =========================================================
// NutriScanAI — Signup Page Behaviour
// Frontend validation + Flask signup API connection
// =========================================================

document.addEventListener('DOMContentLoaded', () => {


  /* ---------- Mouse glow ---------- */
  const glow = document.getElementById('mouseGlow');

  if (glow) {

    window.addEventListener('mousemove', e => {

      glow.style.opacity = '1';
      glow.style.left = e.clientX + 'px';
      glow.style.top = e.clientY + 'px';

    });

    window.addEventListener('mouseleave', () => {

      glow.style.opacity = '0';

    });

  }



  /* ---------- Ripple effect ---------- */
  document.addEventListener('click', e => {

    const target = e.target.closest('.ripple');

    if (!target) return;


    const rect = target.getBoundingClientRect();

    const circle = document.createElement('span');

    const size = Math.max(rect.width, rect.height);


    circle.className = 'ripple-circle';

    circle.style.width = circle.style.height = size + 'px';

    circle.style.left =
      (e.clientX - rect.left - size / 2) + 'px';

    circle.style.top =
      (e.clientY - rect.top - size / 2) + 'px';


    target.appendChild(circle);


    setTimeout(() => circle.remove(), 650);

  });



  /* ---------- Theme toggle ---------- */

  const themeToggle = document.getElementById('themeToggle');


  if (themeToggle) {


    const themeKnob = themeToggle.querySelector('.knob');


    function applyThemeIcon(){

      const isDark =
      document.documentElement.getAttribute('data-theme') === 'dark';


      themeKnob.textContent =
      isDark ? '☀️' : '🌙';

    }


    applyThemeIcon();


    themeToggle.addEventListener('click',()=>{


      const current =
      document.documentElement.getAttribute('data-theme');


      const next =
      current === 'dark' ? 'light' : 'dark';


      document.documentElement.setAttribute(
        'data-theme',
        next
      );


      localStorage.setItem(
        'nutriscan-theme',
        next
      );


      applyThemeIcon();


    });


  }



  /* ---------- Toast ---------- */

  const toastEl = document.getElementById('toast');


  function showToast(message){


    if(!toastEl) return;


    toastEl.textContent = message;


    toastEl.classList.add('show');


    setTimeout(()=>{

      toastEl.classList.remove('show');

    },3000);


  }




  /* ---------- Password visibility ---------- */

  function wireToggle(btnId,inputId){


    const btn=document.getElementById(btnId);

    const input=document.getElementById(inputId);


    if(!btn || !input) return;



    btn.addEventListener('click',()=>{


      if(input.type==="password"){


        input.type="text";

        btn.textContent="🙈";


      }

      else{


        input.type="password";

        btn.textContent="👁";


      }


    });


  }


  wireToggle(
    "togglePassword",
    "password"
  );


  wireToggle(
    "toggleConfirmPassword",
    "confirmPassword"
  );





  /* ---------- Password strength ---------- */

  const passwordInput =
  document.getElementById("password");


  const strengthMeter =
  document.getElementById("strengthMeter");


  const strengthLabel =
  document.getElementById("strengthLabel");



  if(passwordInput){


    passwordInput.addEventListener(
      "input",
      ()=>{


        let score=0;


        let pw=passwordInput.value;


        if(pw.length>=8) score++;

        if(/[A-Z]/.test(pw) &&
           /[a-z]/.test(pw)) score++;

        if(/\d/.test(pw)) score++;

        if(/[^A-Za-z0-9]/.test(pw)) score++;



        if(strengthMeter){

          strengthMeter.className="strength-meter";


          if(score<=1)
          strengthMeter.classList.add("weak");


          else if(score<=3)
          strengthMeter.classList.add("fair");


          else
          strengthMeter.classList.add("strong");

        }



        if(strengthLabel){

          strengthLabel.textContent =
          score<=1 ? "Weak" :
          score<=3 ? "Good" :
          "Strong";

        }


      }
    );

  }




  /* ---------- Signup Form + Flask API ---------- */


  const form =
  document.getElementById("signupForm");



  if(form){


    form.addEventListener(
      "submit",
      async(e)=>{


        e.preventDefault();



        const name =
        document.getElementById("fullName").value.trim();


        const email =
        document.getElementById("email").value.trim();


        const password =
        document.getElementById("password").value;


        const confirmPassword =
        document.getElementById("confirmPassword").value;


        const terms =
        document.getElementById("terms");



        if(!name){

          showToast("Enter your full name");
          return;

        }


        if(!email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)){


          showToast("Enter valid email");

          return;

        }



        if(password.length < 8){

          showToast("Password must contain 8 characters");

          return;

        }



        if(password !== confirmPassword){

          showToast("Passwords do not match");

          return;

        }



        if(terms && !terms.checked){

          showToast("Accept terms to continue");

          return;

        }




        try{


          const response =
          await fetch(
            "http://127.0.0.1:5000/signup",
            {

              method:"POST",

              headers:{

                "Content-Type":"application/json"

              },


              body:JSON.stringify({

                name:name,

                email:email,

                password:password

              })

            }
          );



          const data =
          await response.json();



          if(data.success){


            showToast(
              "Account created! Redirecting..."
            );


            setTimeout(()=>{


              window.location.href="index.html";


            },1500);



          }

          else{


            showToast(data.message);


          }




        }

        catch(error){


          console.error(error);


          showToast(
            "Cannot connect to server"
          );


        }



      }
    );

  }



});