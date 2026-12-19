# Browser relay forms

Filling an external form in a real user session is a one-way action: the page
submits to a third party. Keep attachment explicit and fill it like a person.

- Attach only with `app: "relay"` and an explicit `target`; never a throwaway
  browser or an unrequested tab.
- Fill fields with real typing and selection events. Never assign `.value` or
  dispatch synthetic input.
- Never press Submit, Send, Apply, Finish, or open a file-upload dialog; stop
  and leave the click to the user.
- Never touch legal-entity, equity, banking, or declaration controls.
- Report truncation, dropdown selections that did not verify, and every field
  the page revealed after a change; the visible form is not the whole form.
