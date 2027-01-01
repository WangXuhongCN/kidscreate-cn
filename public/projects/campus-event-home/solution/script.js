const filterButtons = document.querySelectorAll("[data-filter]");
const eventCards = document.querySelectorAll("[data-category]");
const filterStatus = document.querySelector("#filter-status");

for (const button of filterButtons) {
  button.addEventListener("click", () => {
    const selectedFilter = button.dataset.filter;
    let visibleCount = 0;

    for (const otherButton of filterButtons) {
      otherButton.setAttribute("aria-pressed", String(otherButton === button));
    }

    for (const card of eventCards) {
      const isVisible = selectedFilter === "all" || card.dataset.category === selectedFilter;
      card.hidden = !isVisible;
      if (isVisible) visibleCount += 1;
    }

    const filterName = button.textContent.trim();
    filterStatus.textContent = selectedFilter === "all"
      ? `共 ${visibleCount} 项活动`
      : `${filterName}：${visibleCount} 项活动`;
  });
}

for (const button of document.querySelectorAll(".details-toggle")) {
  button.addEventListener("click", () => {
    const details = document.getElementById(button.getAttribute("aria-controls"));
    const willOpen = button.getAttribute("aria-expanded") !== "true";

    details.hidden = !willOpen;
    button.setAttribute("aria-expanded", String(willOpen));
    button.textContent = willOpen ? "收起准备清单" : "看看要准备什么";
  });
}
