import { brackedOpen, colon, exclamation, gT, lT, quotationMarks, singleQuotationMarks } from '../specialchars.regex';

const nonGtBounded = `(?:(?!${gT})[\\s\\S]){0,256}?`;

const regex = new RegExp(
  `(${lT}${exclamation}ENTITY${nonGtBounded}(SYSTEM|PUBLIC)${nonGtBounded}(${quotationMarks}|${singleQuotationMarks})\\w+${colon}//|${lT}xi${colon}include|${lT}xsl${colon}(value-of|copy-of)${nonGtBounded}(${quotationMarks}|${singleQuotationMarks})(system-property|document)${brackedOpen}|${lT}msxsl${colon}script)`,
  'i'
);

export default regex;
