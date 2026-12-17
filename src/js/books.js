import { supabase } from "./supabase-config.js";

const tbody = document.querySelector("#books-body");
const addForm = document.querySelector("#add-book-form");
const logoutBtn = document.querySelector("#logout-btn");
const messageEl = document.querySelector("#books-message");
const emptyEl = document.querySelector("#books-empty");

const FIELDS = ["title", "author", "year", "genre"];

const inputClass =
  "w-full h-10 px-3 bg-surface border border-accent rounded-lg " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

function showMessage(text) {
  messageEl.textContent = text;
  messageEl.classList.remove("hidden");
}

function hideMessage() {
  messageEl.textContent = "";
  messageEl.classList.add("hidden");
}

function createCell(child) {
  const td = document.createElement("td");
  td.className = "p-2 align-middle";
  td.append(child);
  return td;
}

function toggleEmpty() {
  emptyEl.classList.toggle("hidden", tbody.children.length > 0);
}

function renderRow(book) {
  const tr = document.createElement("tr");
  tr.className = "border-t border-accent";

  const inputs = {};
  for (const field of FIELDS) {
    const input = document.createElement("input");
    input.className = inputClass;
    input.type = field === "year" ? "number" : "text";
    input.value = book[field] ?? "";
    input.setAttribute("aria-label", field);
    inputs[field] = input;
    tr.append(createCell(input));
  }

  const actions = document.createElement("div");
  actions.className = "flex gap-2";

  // ✓ — сохранить правку (update)
  const saveBtn = document.createElement("button");
  saveBtn.type = "button";
  saveBtn.textContent = "✓";
  saveBtn.title = "Сохранить";
  saveBtn.className =
    "h-10 w-10 font-bold text-surface bg-primary rounded-lg cursor-pointer hover:brightness-90 disabled:opacity-60";
  saveBtn.addEventListener("click", async () => {
    hideMessage();
    saveBtn.disabled = true;
    const { error } = await supabase
      .from("books")
      .update({
        title: inputs.title.value.trim(),
        author: inputs.author.value.trim(),
        year: Number(inputs.year.value),
        genre: inputs.genre.value.trim(),
      })
      .eq("id", book.id);
    if (error) {
      console.error(error);
      showMessage("Не удалось сохранить изменения");
    }
    saveBtn.disabled = false;
  });

  // Удалить (delete)
  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.textContent = "Удалить";
  deleteBtn.className =
    "h-10 px-3 text-sm font-semibold text-surface bg-danger rounded-lg cursor-pointer hover:brightness-90 disabled:opacity-60";
  deleteBtn.addEventListener("click", async () => {
    hideMessage();
    deleteBtn.disabled = true;
    const { error } = await supabase.from("books").delete().eq("id", book.id);
    if (error) {
      console.error(error);
      showMessage("Не удалось удалить книгу");
      deleteBtn.disabled = false;
      return;
    }
    tr.remove();
    toggleEmpty();
  });

  actions.append(saveBtn, deleteBtn);
  tr.append(createCell(actions));
  return tr;
}

// Читать список (select)
async function loadBooks() {
  tbody.replaceChildren();
  const { data, error } = await supabase
    .from("books")
    .select("*")
    .order("created_at", { ascending: true });
  if (error) {
    console.error(error);
    showMessage("Не удалось загрузить список книг");
  } else {
    data.forEach((book) => tbody.append(renderRow(book)));
  }
  toggleEmpty();
}

// Добавить (insert)
addForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  hideMessage();

  const submitBtn = addForm.querySelector('button[type="submit"]');
  submitBtn.disabled = true;

  const { data, error } = await supabase
    .from("books")
    .insert({
      title: addForm.title.value.trim(),
      author: addForm.author.value.trim(),
      year: Number(addForm.year.value),
      genre: addForm.genre.value.trim(),
    })
    .select()
    .single();

  if (error) {
    console.error(error);
    showMessage("Не удалось добавить книгу");
  } else {
    tbody.append(renderRow(data));
    toggleEmpty();
    addForm.reset();
  }
  submitBtn.disabled = false;
});

logoutBtn.addEventListener("click", async () => {
  await supabase.auth.signOut();
  window.location.href = "./index.html";
});

// Проверка роли admin на странице
async function init() {
  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData.session?.user;
  if (!user) {
    window.location.href = "./index.html";
    return;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role !== "admin") {
    await supabase.auth.signOut();
    window.location.href = "./index.html";
    return;
  }

  document.body.classList.remove("invisible");
  await loadBooks();
}

init();
