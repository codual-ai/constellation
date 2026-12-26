import { type ControllerName, groupBy, type Screen, viewTitles } from "@codual/constellation-core";
import { isChangingValue } from "./changing-values.js";
import { codeOf } from "./screen-identity.js";

/** The end of a class name that says what kind of class it is, not what it shows: `SearchViewController`. */
const CLASS_KIND = /(HostingController|ViewController|Controller|Hosting)$/;
/** A type's name, maybe after its module's, each a capitalized word: `Reader.SinglePageWebView`, not `example.com`. */
const TYPE_PATH = /^\p{Lu}[\p{L}\d_]*(\.\p{Lu}[\p{L}\d_]*)*$/u;
const MODULE_DOT = ".";
const HAS_LOWERCASE = /\p{Ll}/u;
/** How long a framework's own prefix on its base classes is: two capitals. */
const FRAMEWORK_PREFIX_LENGTH = 2;
const WORD_GAP = /\s+/;
const INNER_CAPITAL = /\p{Ll}\p{Lu}/u;

/**
 * Better names, by id, from the code that shows each screen:
 * - a name that is code (`Reader.SinglePageWebView`) or counts something (`4 tabs`) reads as its code's name in words,
 *   as does one that is those words in other capitals (`Database Population`);
 * - a name another code's screen shares, in any capitals and once code reads in words, is its code's name, when that
 *   says more about the same thing (they share a word, and the name doesn't already say it): the settings page titled
 *   "Search", drawn by `SearchSettingsView`, is "Search settings", while the search screen keeps "Search".
 */
export function namesFromCode(screens: readonly Screen[]): Map<string, string> {
  const codeTitles = titlesOfCode(screens);
  const better = new Map<string, string>();
  for (const screen of screens) {
    const title = codeTitles.get(screen.id);
    const isCodeInOtherCapitals = title !== screen.name && title?.toLowerCase() === screen.name.toLowerCase();
    if (title !== undefined && (isRawName(screen.name) || isCodeInOtherCapitals))
      better.set(screen.id, title);
  }
  const named = screens.map((screen) => ({ screen, name: better.get(screen.id) ?? screen.name }));
  for (const sharing of groupBy(named, ({ name }) => name.toLowerCase()).values()) {
    if (new Set(sharing.map(({ screen }) => codeOf(screen))).size < 2) continue;
    for (const { screen, name } of sharing) {
      const title = codeTitles.get(screen.id);
      const saysMore = title !== undefined && sharesWord(name, title) && !saysAlready(name, title);
      if (saysMore) better.set(screen.id, title);
    }
  }
  return better;
}

/**
 * Each screen's code name in words, by id, without a prefix most of them share (an app's own, such as `RD`); from
 * the name itself when that is code and no code is known.
 */
function titlesOfCode(screens: readonly Screen[]): Map<string, string> {
  const named = screens.flatMap((screen) => {
    const isTypePath = TYPE_PATH.test(screen.name) && screen.name.includes(MODULE_DOT);
    const name = codeName(screen.controller) ?? (isTypePath ? typeName(screen.name) : undefined);
    return name === undefined ? [] : [{ id: screen.id, name }];
  });
  const titles = viewTitles(named.map(({ name }) => name));
  return new Map(named.flatMap(({ id }, index) => (titles[index] ? [[id, titles[index]]] : [])));
}

/**
 * The code's name as written, which the map reads in words: the hosted view's, else the class's. None when it says
 * nothing in words, as a bare `ViewController` or code whose name couldn't be read.
 */
export function writtenCodeName(code: ControllerName): string | undefined {
  if (code.kind === "unresolved" || codeName(code) === undefined) return undefined;
  return code.kind === "viewController" ? (code.typeArgument ?? code.name) : code.name;
}

/** The type a screen's code is named by: the view it hosts, else its class without the kind; none when unread. */
function codeName(controller: ControllerName | undefined): string | undefined {
  if (controller === undefined || controller.kind === "unresolved") return undefined;
  if (controller.kind === "swiftUIView") return controller.name;
  return controller.typeArgument ?? typeName(controller.name);
}

/**
 * A type's name without its module or the kind of class it is: `Reader.YearInReviewHosting` is `YearInReview`; none
 * when no word is left, as of a bare `ViewController`, or only a two-letter framework prefix, as of
 * `UIViewController`; an acronym, as of `PDFViewController`, stays.
 */
function typeName(name: string): string | undefined {
  const type = (name.split(MODULE_DOT).at(-1) ?? name).replace(CLASS_KIND, "");
  return HAS_LOWERCASE.test(type) || type.length > FRAMEWORK_PREFIX_LENGTH ? type : undefined;
}

/** Whether a name reads as code, or counts something, rather than naming the screen in words. */
const isRawName = (name: string) => isCodeLike(name) || isChangingValue(name);

const isCodeLike = (name: string) =>
  TYPE_PATH.test(name) && (name.includes(MODULE_DOT) || INNER_CAPITAL.test(name));

/** Whether two names have a word in common, in any case: "Reader languages" and "Preferred languages" do. */
function sharesWord(name: string, other: string): boolean {
  const words = new Set(name.toLowerCase().split(WORD_GAP));
  return other
    .toLowerCase()
    .split(WORD_GAP)
    .some((word) => words.has(word));
}

/** Whether `name` already holds `words` as whole words, in any case: "Reader languages" says "Languages". */
const saysAlready = (name: string, words: string) =>
  ` ${name.toLowerCase()} `.includes(` ${words.toLowerCase()} `);
