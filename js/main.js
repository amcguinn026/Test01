// Show the current year in the footer.
document.getElementById("year").textContent = new Date().getFullYear();

// A simple click counter to show JavaScript is working.
const button = document.getElementById("counter-btn");
let count = 0;

button.addEventListener("click", () => {
  count += 1;
  button.textContent = `Clicked ${count} time${count === 1 ? "" : "s"}`;
});
