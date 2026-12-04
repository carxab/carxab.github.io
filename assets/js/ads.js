/* AdSense display units inside the page's own blocks.
 *
 * One-time setup in AdSense:
 *   1. Ads -> By ad unit -> Display -> Create (responsive).
 *   2. Copy the data-ad-slot number (10 digits) of the new unit.
 *   3. Paste it into AD_SLOT below and commit.
 * The same responsive unit may be reused by every block on the page.
 *
 * While AD_SLOT is empty, or when AdSense cannot fill a block (ad blocker,
 * no inventory), the block clears itself and stays hidden.
 */
(function () {
  "use strict";

  var CLIENT = "ca-pub-8172797184876704";
  var AD_SLOT = ""; // e.g. "1234567890"

  if (!AD_SLOT) return;

  var slots = document.querySelectorAll(".ad-slot[data-slot]");
  if (!slots.length) return;

  Array.prototype.forEach.call(slots, function (slot) {
    var ins = document.createElement("ins");
    ins.className = "adsbygoogle";
    ins.style.display = "block";
    ins.style.width = "100%";
    ins.setAttribute("data-ad-client", CLIENT);
    ins.setAttribute("data-ad-slot", AD_SLOT);
    ins.setAttribute("data-ad-format", "auto");
    ins.setAttribute("data-full-width-responsive", "true");

    slot.textContent = "";
    slot.removeAttribute("aria-hidden");
    slot.appendChild(ins);

    // A block that never fills would leave an empty dashed box on the page.
    var polls = 0;
    var poll = setInterval(function () {
      var status = ins.getAttribute("data-ad-status");
      if (status === "filled") {
        clearInterval(poll);
        return;
      }
      if (status === "unfilled" || ++polls > 40) {
        clearInterval(poll);
        slot.textContent = "";
      }
    }, 250);

    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (e) {
      // AdSense was blocked or is unavailable: keep the block hidden.
      clearInterval(poll);
      slot.textContent = "";
    }
  });
})();
