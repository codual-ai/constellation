import type { ControllerName, Screen } from "@codual/constellation-core";
import { allElements, hasPasswordField, type ScreenElement } from "@codual/runner";
import { backButton, barContents, hasBars, hasNavigationBar, outsideLists } from "./elements.js";
import {
  fingerprintOf,
  ignoringNumbers,
  navigationTitle,
  screenFingerprint,
  screenSkeleton,
  shownBarTitle,
  withoutButtonText,
} from "./fingerprint.js";

/** Fields that hold text someone wrote; not a search field, which can show its placeholder as its value. */
const EDITABLE_TEXT_ROLES: ReadonlySet<string> = new Set(["textField", "textView"]);

/** The code that shows a screen, as the running app named it, in one string: equal strings, the same code. */
export function codeKey(code: ControllerName): string {
  if (code.kind === "unresolved") return JSON.stringify([code.kind, code.rawName]);
  const typeArgument = code.kind === "viewController" ? code.typeArgument : undefined;
  return JSON.stringify([code.kind, code.module ?? "", code.name, typeArgument ?? ""]);
}

/**
 * The id of the screen a look shows. Shown by known code, the screen is that code and its fixed title, or the code
 * alone when it has none. So the same code with another title (one web view showing two pages) is another screen,
 * while what changes around it is the same screen: rows, results, an article's text, and bar buttons that depend on
 * the way there (back, home) or slide in with a mode (find in page, a search under way). A screen without bars has no
 * title to read, so its skeleton, as `screenSkeleton` reads it, stands in, as it does for a sign-in screen; without
 * known code, the skeleton alone decides.
 */
export function screenId(elements: readonly ScreenElement[], code: ControllerName | undefined): string {
  if (code === undefined) return screenFingerprint(elements);
  // Apart from the screen it signs in to, even when it shares that screen's code and title.
  if (hasPasswordField(elements))
    return fingerprintOf(["code", codeKey(code), { signIn: screenSkeleton(elements) }]);
  if (!hasBars(elements))
    return fingerprintOf(["code", codeKey(code), { skeleton: screenSkeleton(elements) }]);
  const title = fixedTitle(elements);
  return title === undefined ? fingerprintOf(["code", codeKey(code), {}]) : titledId(code, title);
}

/**
 * The navigation bar's title, unless it comes from the content and changes with it: the content shows the same text,
 * as an article shows its name, or a field on screen holds it, as a list someone made and can rename. Undefined when
 * there is no fixed title.
 */
export function fixedTitle(elements: readonly ScreenElement[]): string | undefined {
  const title = navigationTitle(elements);
  if (title === undefined) return undefined;
  // Not a button's own text, which names the button.
  const shown = withoutButtonText(elements);
  const inBars = new Set(barContents(shown));
  // Outside lists, so a row that happens to read like the title doesn't make it content.
  const isInContent = outsideLists(shown).some(
    (element) => element.role === "text" && element.label === title && !inBars.has(element),
  );
  const isInField = allElements(elements).some(
    (element) => EDITABLE_TEXT_ROLES.has(element.role) && element.value === title,
  );
  return isInContent || isInField ? undefined : title;
}

/**
 * Whether `look` is the screen beneath in a mode that hides its title, such as a search under way: the same code, a
 * navigation bar showing no title at all (not even one that changes), a screen beneath that showed one, and a way
 * back only if the screen beneath had one, since a page pushed on top gains one. Never a sign-in form, its own.
 */
export function isTitleHiddenByMode(
  beneath: { code: ControllerName | undefined; isTitled: boolean; hasBack: boolean },
  look: { elements: readonly ScreenElement[]; code: ControllerName | undefined },
): boolean {
  if (beneath.code === undefined || look.code === undefined || !beneath.isTitled) return false;
  if (codeKey(beneath.code) !== codeKey(look.code) || hasPasswordField(look.elements)) return false;
  if (backButton(look.elements) !== undefined && !beneath.hasBack) return false;
  return hasNavigationBar(look.elements) && shownBarTitle(look.elements) === undefined;
}

const titledId = (code: ControllerName, title: string) =>
  fingerprintOf(["code", codeKey(code), { title: ignoringNumbers(title) }]);

/**
 * Whether `look` is a panel open over the screen beneath, such as a filter, a sort menu or an alert: the same code
 * shows both, and the look has no navigation or tab bar of its own while the screen beneath has one. Never without
 * known code.
 */
export function isPanelOver(
  beneath: { code: ControllerName | undefined; hasBars: boolean },
  look: { elements: readonly ScreenElement[]; code: ControllerName | undefined },
): boolean {
  if (beneath.code === undefined || look.code === undefined || !beneath.hasBars) return false;
  return codeKey(beneath.code) === codeKey(look.code) && !hasBars(look.elements);
}

/** Which code shows the screen; a screen without known code counts as its own. */
export const codeOf = (screen: Screen) =>
  screen.controller === undefined ? `screen ${screen.id}` : codeKey(screen.controller);
