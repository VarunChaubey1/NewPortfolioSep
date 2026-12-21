const copy = document.querySelector("#copy-summary");
copy.hidden = false;
copy.onclick = async () => {
  const summary = document.querySelector("#summary");
  const text = "Varun Kumar Chaubey — " + summary.textContent + "\ncontact@analystvarun.com · https://www.analystvarun.com/recruiter";
  try {
    await navigator.clipboard.writeText(text);
    copy.textContent = "Candidate summary copied";
  } catch {
    const box = document.createElement("textarea");
    box.readOnly = true;
    box.value = text;
    box.setAttribute("aria-label","Candidate summary to copy");
    copy.after(box);
    box.focus();
    box.select();
    copy.hidden = true;
  }
};
