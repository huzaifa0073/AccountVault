/**
 * Destination guards shared by the Pages Functions API and the browser UI.
 * The server remains authoritative; the client only pre-checks.
 *
 * US/Canada means an allowlist of real NPAs (area codes). Other NANP places
 * (Bahamas +1242, Jamaica +1876, Dominican Republic +1809/829/849, Montserrat
 * +1664, and the rest of the Caribbean) are rejected as international.
 * Toll-free 800/888/… is blocked on outbound texts and calls (cost risk).
 */

const NANP_E164 = /^\+1[2-9]\d{2}[2-9]\d{6}$/;

/** NPA prefixes that are premium, personal, or otherwise not person-to-person. */
const BLOCKED_NPA = new Set(['500', '700', '900', '976']);

/** Toll-free NPAs. Blocked for outbound SMS and calls for now (cost risk). */
export const TOLL_FREE_NPAS = Object.freeze(
  new Set(['800', '822', '833', '844', '855', '866', '877', '888'])
);

/**
 * Real US (incl. territories) and Canadian area codes. Caribbean NANP NPAs
 * are intentionally absent: 242, 246, 264, 268, 284, 345, 441, 473, 649, 658,
 * 664, 721, 758, 767, 784, 809, 829, 849, 868, 869, 876.
 */
const US_CA_NPAS = new Set(
  `
  201 202 203 205 206 207 208 209 210 212 213 214 215 216 217 218 219 220 223 224
  225 226 227 228 229 231 234 236 239 240 248 249 250 251 252 253 254 256 257 260
  262 263 267 269 270 272 274 276 279 281 283 289 301 302 303 304 305 306 307 308
  309 310 312 313 314 315 316 317 318 319 320 321 323 324 325 326 327 329 330 331
  332 334 336 337 339 340 341 343 346 347 350 351 352 353 354 360 361 363 364 365
  367 368 369 380 382 385 386 387 401 402 403 404 405 406 407 408 409 410 412 413
  414 415 416 417 418 419 423 424 425 428 430 431 432 434 435 436 437 438 440 442
  443 445 447 448 450 458 460 463 464 468 469 470 472 474 475 478 479 480 484 501
  502 503 504 505 506 507 508 509 510 512 513 514 515 516 517 518 519 520 530 531
  534 539 540 541 548 551 557 559 561 562 563 564 567 570 571 572 573 574 575 579
  580 581 582 584 585 586 587 601 602 603 604 605 606 607 608 609 610 612 613 614
  615 616 617 618 619 620 623 626 628 629 630 631 636 639 640 641 645 646 647 650
  651 656 657 659 660 661 662 667 669 670 671 672 678 680 681 682 683 684 689 701
  702 703 704 705 706 707 708 709 712 713 714 715 716 717 718 719 720 724 725 726
  727 728 730 731 732 734 737 738 740 742 743 747 748 753 754 757 760 762 763 765
  769 770 771 772 773 774 775 778 779 780 781 782 785 786 787 801 802 803 804 805
  806 807 808 810 812 813 814 815 816 817 818 819 820 821 825 826 828 830 831 832
  835 838 839 840 843 845 847 848 850 854 856 857 858 859 860 862 863 864 865 867
  870 872 873 878 879 901 902 903 904 905 906 907 908 909 910 912 913 914 915 916
  917 918 919 920 925 928 929 930 931 934 936 937 938 939 940 941 942 943 945 947
  948 949 951 952 954 956 959 970 971 972 973 975 978 979 980 983 984 985 986 989
  `
    .trim()
    .split(/\s+/)
);

/** 911 / 933-style numbers we never originate to. */
const EMERGENCY_DIGITS = new Set(['911', '933', '988', '112']);

const N11 = new Set(['211', '311', '411', '511', '611', '711', '811', '911']);

export const STOP_KEYWORDS = Object.freeze([
  'stop',
  'stopall',
  'unsubscribe',
  'cancel',
  'end',
  'quit',
  'arret',
  'arrêt'
]);
export const START_KEYWORDS = Object.freeze(['start', 'unstop', 'yes']);

export function phoneError(message, status = 400, code = 'invalid') {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  return error;
}

/** Digits only, stripped of formatting. */
export function destinationDigits(value) {
  return String(value ?? '').replace(/\D/g, '');
}

function nationalDigits(digits) {
  if (digits.length === 11 && digits.startsWith('1')) return digits.slice(1);
  return digits;
}

function keywordBody(text) {
  return String(text || '')
    .trim()
    .toLowerCase()
    .replace(/[!?.,]+$/g, '')
    .trim();
}

export function isStopKeyword(text) {
  return STOP_KEYWORDS.includes(keywordBody(text));
}

export function isStartKeyword(text) {
  return START_KEYWORDS.includes(keywordBody(text));
}

/**
 * NANP-shaped E.164 without the US/CA allowlist. Used to store STOP senders
 * when Telnyx omits the leading '+'.
 */
export function toE164Nanp(value) {
  const raw = String(value ?? '').trim();
  const digits = destinationDigits(raw);
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
  if (digits.length === 10 && /^[2-9]\d{9}$/.test(digits)) return `+1${digits}`;
  if (/^\+1[2-9]\d{9}$/.test(raw.replace(/[\s()-]/g, ''))) {
    return `+1${destinationDigits(raw).slice(-10)}`;
  }
  return '';
}

export function isEmergencyNumber(value) {
  const digits = destinationDigits(value);
  const national = nationalDigits(digits);
  if (EMERGENCY_DIGITS.has(digits) || EMERGENCY_DIGITS.has(national)) return true;
  if (digits === '1911' || digits === '1933' || digits === '1988') return true;
  return false;
}

export function isN11Number(value) {
  const digits = destinationDigits(value);
  const national = nationalDigits(digits);
  return N11.has(digits) || N11.has(national);
}

export function isShortCode(value) {
  const digits = destinationDigits(value);
  const national = nationalDigits(digits);
  return national.length >= 3 && national.length <= 6 && !isEmergencyNumber(value);
}

export function isPremiumRate(value) {
  const digits = destinationDigits(value);
  const national = nationalDigits(digits);
  if (national.length !== 10) return false;
  return BLOCKED_NPA.has(national.slice(0, 3));
}

export function isTollFreeNumber(value) {
  const digits = destinationDigits(value);
  const national = nationalDigits(digits);
  if (national.length !== 10) return false;
  return TOLL_FREE_NPAS.has(national.slice(0, 3));
}

export function isUsCaAreaCode(npa) {
  return US_CA_NPAS.has(String(npa || ''));
}

/**
 * Classify a user-entered destination for SMS or voice.
 * Only real US/Canada area codes are allowed. Emergency, short codes,
 * premium-rate, toll-free, Caribbean NANP, and international numbers
 * are rejected with a stable code.
 *
 * @returns {{ ok: true, e164: string } | { ok: false, code: string, message: string }}
 */
export function classifyDestination(value, { kind = 'sms' } = {}) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) {
    return { ok: false, code: 'invalid_number', message: 'Enter a US or Canadian number.' };
  }
  if (isEmergencyNumber(trimmed)) {
    return {
      ok: false,
      code: 'emergency_blocked',
      message:
        kind === 'call'
          ? 'Emergency calling isn’t supported on this number. Use your regular phone for 911.'
          : 'This number can’t send texts to emergency services. Use your regular phone.'
    };
  }
  if (isShortCode(trimmed) || isN11Number(trimmed)) {
    return {
      ok: false,
      code: 'short_code_blocked',
      message: 'Short codes and N11 numbers aren’t supported. US and Canadian mobile/landline numbers only.'
    };
  }
  if (isPremiumRate(trimmed)) {
    return {
      ok: false,
      code: 'premium_blocked',
      message: 'Premium-rate numbers aren’t supported.'
    };
  }
  if (isTollFreeNumber(trimmed)) {
    return {
      ok: false,
      code: 'toll_free_blocked',
      message: 'Toll-free numbers (800, 888, and similar) aren’t supported on this line.'
    };
  }

  const e164 = toE164Nanp(trimmed);
  if (!e164 || !NANP_E164.test(e164)) {
    const digits = destinationDigits(trimmed);
    if (digits.length > 11 || (digits.length >= 10 && !digits.startsWith('1') && digits.length !== 10)) {
      return {
        ok: false,
        code: 'international_blocked',
        message: 'This number only texts and calls US and Canadian numbers.'
      };
    }
    return {
      ok: false,
      code: 'invalid_number',
      message: 'Enter a valid US or Canadian number.'
    };
  }

  const npa = e164.slice(2, 5);
  if (TOLL_FREE_NPAS.has(npa)) {
    return {
      ok: false,
      code: 'toll_free_blocked',
      message: 'Toll-free numbers (800, 888, and similar) aren’t supported on this line.'
    };
  }
  if (BLOCKED_NPA.has(npa)) {
    return { ok: false, code: 'premium_blocked', message: 'Premium-rate numbers aren’t supported.' };
  }
  if (!US_CA_NPAS.has(npa)) {
    return {
      ok: false,
      code: 'international_blocked',
      message: 'This number only texts and calls US and Canadian numbers.'
    };
  }
  return { ok: true, e164 };
}
