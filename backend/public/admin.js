function showSection(sectionName) {
  const navButtons = document.querySelectorAll('.nav-button');
  let i;

  for (i = 0; i < navButtons.length; i++) {
    const button = navButtons[i];
    if (button.dataset.section === sectionName) {
      button.classList.add('active');
    } else {
      button.classList.remove('active');
    }
  }

  const sections = document.querySelectorAll('.admin-section');
  for (i = 0; i < sections.length; i++) {
    const section = sections[i];
    if (section.id === 'section-' + sectionName) {
      section.classList.remove('hidden');
    } else {
      section.classList.add('hidden');
    }
  }
}

function onNavButtonClick() {
  showSection(this.dataset.section);
}

function setupSectionNavigation() {
  const navButtons = document.querySelectorAll('.nav-button');
  let i;

  for (i = 0; i < navButtons.length; i++) {
    navButtons[i].addEventListener('click', onNavButtonClick);
  }
}

setupSectionNavigation();
