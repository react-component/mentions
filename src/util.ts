import type { MentionsProps } from './Mentions';
import type { OptionProps } from './Option';

/**
 * Cut input selection into 2 part and return text before selection start
 */
export function getBeforeSelectionText(input: HTMLTextAreaElement) {
  const { selectionStart } = input;
  return input.value.slice(0, selectionStart);
}

interface MeasureIndex {
  location: number;
  prefix: string;
}
/**
 * Find the last match prefix index
 */
export function getLastMeasureIndex(
  text: string,
  prefix: string[],
): MeasureIndex {
  return prefix.reduce(
    (lastMatch: MeasureIndex, prefixStr): MeasureIndex => {
      const lastIndex = text.lastIndexOf(prefixStr);
      if (lastIndex > lastMatch.location) {
        return {
          location: lastIndex,
          prefix: prefixStr,
        };
      }
      return lastMatch;
    },
    { location: -1, prefix: '' },
  );
}

interface MeasureConfig {
  measureLocation: number;
  prefix: string;
  targetText: string;
  selectionStart: number;
  split: string;
}

function lower(char: string | undefined): string {
  return (char || '').toLowerCase();
}

function getMatchLength(text: string, targetText: string, split = '') {
  const firstChar = text[0];
  if (!firstChar || firstChar === split) {
    return 0;
  }

  // Reuse matching text without consuming a multi-character split.
  for (let i = 0; i < targetText.length; i += 1) {
    if (
      (split.length > 1 && text.startsWith(split, i)) ||
      lower(text[i]) !== lower(targetText[i])
    ) {
      return i;
    }
  }

  return targetText.length;
}

/**
 * Paint targetText into current text:
 *  text: little@litest
 *  targetText: light
 *  => little @light test
 */
export function replaceWithMeasure(text: string, measureConfig: MeasureConfig) {
  const { measureLocation, prefix, targetText, selectionStart, split } =
    measureConfig;

  // Before text will append one space if have other text
  let beforeMeasureText = text.slice(0, measureLocation);
  if (split && beforeMeasureText.endsWith(split)) {
    beforeMeasureText = beforeMeasureText.slice(
      0,
      beforeMeasureText.length - split.length,
    );
  }
  if (beforeMeasureText) {
    beforeMeasureText = `${beforeMeasureText}${split}`;
  }

  // Cut duplicate string with current targetText
  const queryStart = measureLocation + prefix.length;
  const after = text.slice(selectionStart);
  const remaining = targetText.slice(selectionStart - queryStart);
  const matched = getMatchLength(after, remaining, split);

  // Cross a split only if the entire option, including the query, matches.
  const reuseOption =
    split.length > 1 &&
    after.startsWith(split, matched) &&
    remaining.startsWith(split, matched) &&
    (after.length === remaining.length ||
      after.startsWith(split, remaining.length)) &&
    getMatchLength(text.slice(queryStart), targetText) === targetText.length;
  let restText = after.slice(reuseOption ? remaining.length : matched);
  if (restText.slice(0, split.length) === split) {
    restText = restText.slice(split.length);
  }

  const connectedStartText = `${beforeMeasureText}${prefix}${targetText}${split}`;

  return {
    text: `${connectedStartText}${restText}`,
    selectionLocation: connectedStartText.length,
  };
}

export function setInputSelection(
  input: HTMLTextAreaElement,
  location: number,
) {
  input.setSelectionRange(location, location);

  /**
   * Reset caret into view.
   * Since this function always called by user control, it's safe to focus element.
   */
  input.blur();
  input.focus();
}

export function validateSearch(text: string, split: MentionsProps['split']) {
  return !split || text.indexOf(split) === -1;
}

export function filterOption(
  input: string,
  { value = '' }: OptionProps,
): boolean {
  const lowerCase = input.toLowerCase();
  return value.toLowerCase().indexOf(lowerCase) !== -1;
}
