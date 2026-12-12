/** Whether this occurrence has a different meaning from the English glossary entry. Match the
 * words around the occurrence: a real tab, library row or TV season elsewhere still counts. */
export function isOtherSense(term: string, text: string, start: number, end: number, description = ""): boolean {
  switch (term) {
    case "Row":
      // Consecutive playback. Titles can also be displayed literally “in a row”.
      return /\b(?:episodes|titles|videos|tracks) play(?:ed)? in a $/i.test(text.slice(0, start))
        && text.slice(start, end) === "row";
    case "Account":
      // A file record explains a file. “Accounts for children” still refers to accounts.
      return /\b(?:record|entry) $/i.test(text.slice(0, start)) && /^accounts for\b/i.test(text.slice(start));
    case "Add":
      // A sum, as opposed to an instruction such as “Add up to five profiles”.
      return /\b(?:they|these|those|counts|totals|numbers|values) $/i.test(text.slice(0, start)) && /^add up to\b/i.test(text.slice(start));
    case "Discover":
      // Finding servers or artwork. Preserve the label in “go to Discover”.
      return /^(?:discover|discovers) (?:and caches? )?(?:(?:your|missing|provider) )*(?:servers?|artwork)\b/.test(text.slice(start));
    case "Season": {
      // A holiday's configured date range. “In season 2” still denotes a TV season here.
      if (!/\bholidays?\b/i.test(description)) return false;
      const before = text.slice(0, start);
      const after = text.slice(end);
      return text.slice(start, end) === "season" && /\b(?:in|with the) $/i.test(before) &&
        (/^\s*(?:$|[.,;:!?<()])/.test(after) || (/\bholiday is in $/i.test(before) && /^ and\b/.test(after)));
    }
    default:
      return false;
  }
}
