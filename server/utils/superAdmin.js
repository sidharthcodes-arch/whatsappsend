function getSuperAdminEmails() {
  return String(process.env.SUPER_ADMIN_EMAILS || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

function isSuperAdminEmail(email) {
  const clean = String(email || "")
    .trim()
    .toLowerCase();
  if (!clean) return false;
  return getSuperAdminEmails().includes(clean);
}

module.exports = {
  getSuperAdminEmails,
  isSuperAdminEmail,
};
