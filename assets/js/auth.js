
// NexLi Authentication Engine
// Uses the Supabase client initialized in supabase.js.

(() => {
  const client = window.supabaseClient;

  if (!client) {
    console.error("NexLi: Supabase client is not initialized.");
    return;
  }

  const CUSTOMER_DASHBOARD = "customer-dashboard.html";
  const SELLER_DASHBOARD = "seller-dashboard.html";

  function showMessage(element, message, success = false) {
    if (!element) return;
    element.textContent = message;
    element.style.display = "block";
    element.style.color = success ? "#16803c" : "#c0392b";
  }

  async function getProfile(userId) {
    const { data, error } = await client
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .single();

    if (error) throw error;
    return data;
  }

  async function ensureSellerStore(user) {
    const profile = await getProfile(user.id);

    if (profile.role !== "seller") return;

    const { data: existingStore, error: lookupError } = await client
      .from("stores")
      .select("id")
      .eq("owner_id", user.id)
      .maybeSingle();

    if (lookupError) throw lookupError;
    if (existingStore) return;

    const metadata = user.user_metadata || {};

    if (!metadata.business_name) {
      throw new Error(
        "Your seller account does not have a store name. Please contact support."
      );
    }

    const { error: insertError } = await client.from("stores").insert({
      owner_id: user.id,
      business_name: metadata.business_name,
      business_type: metadata.business_type || "both",
      category: metadata.category || null,
      description: metadata.description || null
    });

    if (insertError) throw insertError;
  }

  async function redirectByRole(user) {
    const profile = await getProfile(user.id);

    if (profile.role === "seller") {
      await ensureSellerStore(user);
      window.location.href = SELLER_DASHBOARD;
    } else {
      window.location.href = CUSTOMER_DASHBOARD;
    }
  }

  // CUSTOMER / SELLER REGISTRATION
  const registrationForm = document.getElementById("registrationForm");

  if (registrationForm) {
    const roleInputs = document.querySelectorAll('input[name="accountType"]');
    const sellerFields = document.getElementById("sellerFields");
    const message = document.getElementById("registrationMessage");

    function updateSellerFields() {
      const selectedRole = document.querySelector(
        'input[name="accountType"]:checked'
      )?.value;

      const isSeller = selectedRole === "seller";

      sellerFields.hidden = !isSeller;

      sellerFields.querySelectorAll("input, select, textarea").forEach(field => {
        field.required = isSeller && field.dataset.required === "true";
      });
    }

    roleInputs.forEach(input => {
      input.addEventListener("change", updateSellerFields);
    });

    updateSellerFields();

    registrationForm.addEventListener("submit", async event => {
      event.preventDefault();

      const submitButton = registrationForm.querySelector(
        'button[type="submit"]'
      );

      const form = new FormData(registrationForm);
      const role = form.get("accountType");
      const password = form.get("password");
      const confirmPassword = form.get("confirmPassword");

      if (password !== confirmPassword) {
        showMessage(message, "Your passwords do not match.");
        return;
      }

      if (password.length < 8) {
        showMessage(message, "Your password must contain at least 8 characters.");
        return;
      }

      submitButton.disabled = true;
      submitButton.textContent = "Creating your account...";

      try {
        const fullName = `${form.get("firstName").trim()} ${form.get("lastName").trim()}`;

        const metadata = {
          role,
          full_name: fullName,
          phone: form.get("phone").trim(),
          country: form.get("country").trim()
        };

        if (role === "seller") {
          metadata.business_name = form.get("businessName").trim();
          metadata.business_type = form.get("businessType");
          metadata.category = form.get("businessCategory").trim();
          metadata.description = form.get("businessDescription").trim();
        }

        const { data, error } = await client.auth.signUp({
          email: form.get("email").trim(),
          password,
          options: {
            data: metadata,
            emailRedirectTo:
              "https://tdataplayground.github.io/NexLi/login.html"
          }
        });

        if (error) throw error;

        if (data.session && data.user) {
          if (role === "seller") {
            await ensureSellerStore(data.user);
          }

          showMessage(message, "Account created successfully. Redirecting...", true);
          await redirectByRole(data.user);
        } else {
          showMessage(
            message,
            "Registration successful! Check your email for the confirmation link. After confirming, sign in to access your NexLi account.",
            true
          );
          registrationForm.reset();
          updateSellerFields();
        }
      } catch (error) {
        console.error("Registration error:", error);
        showMessage(message, error.message || "Registration failed. Please try again.");
      } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Create Account";
      }
    });
  }

  // LOGIN
  const loginForm = document.getElementById("loginForm");

  if (loginForm) {
    const message = document.getElementById("loginMessage");

    loginForm.addEventListener("submit", async event => {
      event.preventDefault();

      const submitButton = loginForm.querySelector('button[type="submit"]');
      const email = document.getElementById("loginEmail").value.trim();
      const password = document.getElementById("loginPassword").value;

      submitButton.disabled = true;
      submitButton.textContent = "Signing in...";

      try {
        const { data, error } = await client.auth.signInWithPassword({
          email,
          password
        });

        if (error) throw error;

        showMessage(message, "Login successful. Redirecting...", true);
        await redirectByRole(data.user);
      } catch (error) {
        console.error("Login error:", error);
        showMessage(message, error.message || "Unable to sign in. Check your details.");
      } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Sign In";
      }
    });
  }

  // LOGOUT - available to dashboard pages
  window.nexliSignOut = async function () {
    const { error } = await client.auth.signOut();

    if (error) {
      alert("Unable to sign out: " + error.message);
      return;
    }

    window.location.href = "login.html";
  };
})();
