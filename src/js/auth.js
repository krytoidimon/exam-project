import { supabase } from "./supabase-config.js";

const messageEl = document.querySelector("#auth-message");
const passwordInput = document.querySelector("#password");
const togglePasswordBtn = document.querySelector("#toggle-password");

function showMessage(text) {
  if (!messageEl) return;
  messageEl.textContent = text;
  messageEl.classList.remove("hidden");
}

function hideMessage() {
  if (!messageEl) return;
  messageEl.textContent = "";
  messageEl.classList.add("hidden");
}

function getAuthErrorMessage(error) {
  const code = error?.code || "";
  const msg = (error?.message || "").toLowerCase();

  if (code === "user_already_exists" || msg.includes("already registered")) {
    return "Пользователь с таким email уже зарегистрирован";
  }
  if (code === "invalid_credentials" || msg.includes("invalid login")) {
    return "Неверный email или пароль";
  }
  if (code === "weak_password" || msg.includes("at least 6")) {
    return "Пароль должен содержать минимум 6 символов";
  }
  if (code === "email_address_invalid" || msg.includes("invalid email")) {
    return "Введите корректный email";
  }
  if (code === "email_not_confirmed") {
    return "Подтвердите email по ссылке из письма";
  }
  return "Не удалось выполнить операцию. Попробуйте ещё раз";
}

togglePasswordBtn?.addEventListener("click", () => {
  if (!passwordInput) return;
  const isHidden = passwordInput.type === "password";
  passwordInput.type = isHidden ? "text" : "password";
  togglePasswordBtn.textContent = isHidden ? "Скрыть" : "Показать";
  togglePasswordBtn.setAttribute("aria-pressed", String(isHidden));
});

// Регистрация: профиль с ролью user создаёт триггер в базе данных
const registerForm = document.querySelector("#register-form");
registerForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  hideMessage();

  const email = registerForm.email.value.trim();
  const password = registerForm.password.value;
  const submitBtn = registerForm.querySelector('button[type="submit"]');
  submitBtn.disabled = true;

  try {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;

    // Supabase при повторной регистрации существующего email не бросает ошибку,
    // а возвращает пользователя с пустым identities
    if (data.user && data.user.identities?.length === 0) {
      showMessage("Пользователь с таким email уже зарегистрирован");
      return;
    }

    // Выходим, чтобы пользователь вошёл через форму входа
    await supabase.auth.signOut();
    window.location.href = "./index.html";
  } catch (error) {
    showMessage(getAuthErrorMessage(error));
  } finally {
    submitBtn.disabled = false;
  }
});

// Вход: пускаем только role === "admin"
const loginForm = document.querySelector("#login-form");
loginForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  hideMessage();

  const email = loginForm.email.value.trim();
  const password = loginForm.password.value;
  const submitBtn = loginForm.querySelector('button[type="submit"]');
  submitBtn.disabled = true;

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .maybeSingle();

    if (profile?.role === "admin") {
      window.location.href = "./admin.html";
      return;
    }

    await supabase.auth.signOut();
    showMessage("Нет доступа");
  } catch (error) {
    showMessage(getAuthErrorMessage(error));
  } finally {
    submitBtn.disabled = false;
  }
});
