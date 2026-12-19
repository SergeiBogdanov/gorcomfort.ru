function getPhoneLinks(digits, siteUrl) {
  const number = `+${digits}`;
  // The fragment stays in the browser and out of HTTP request logs.
  return { number, callUrl: `${siteUrl}/pages/call.html#${digits}` };
}

module.exports = { getPhoneLinks };
