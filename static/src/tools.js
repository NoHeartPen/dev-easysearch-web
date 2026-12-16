// 纯工具模块，无任何依赖关系

/**
 * 通过假名判断是否是日语
 * @param {string} text 需要判断语种的文本
 * @returns {boolean}
 */
export function hasJapanese(text) {
    if (!text) return false;
    // 平假名 3040-309F，片假名 30A0-30FF，日文标点 3000-303F，常用汉字 4E00-9FFF
    // 注意：中文也在 4E00-9FFF，因此为了“没有日语字符时走英语逻辑”，这里只要命中假名就判定为日语存在
    return /[\u3040-\u30FF]/.test(text);
}

/**
 * 获取光标处附近的英文单词
 * @param {string} textareaText 文本框内容
 * @param {number} position 光标位置
 * @returns {Array<string>} 光标处附近的英文单词
 */
export function getCursorEnglishWord(textareaText, position) {
  let start = position, end = position;

  // 向前扫描，寻找单词的起始位置
  while (start > 0 && /\w/.test(textareaText[start - 1])) {
    // 查找单词边界
    start--;
  }
  // 向后扫描，寻找单词的结束位置
  while (end < textareaText.length && /\w/.test(textareaText[end])) {
    end++;
  }

  const word = position === textareaText.length
      ? textareaText.match(/\w+/g)?.at(-1)
      : textareaText.substring(start, end);
  return word?.split('_') ?? [];
}

/**
 * 获取光标处的单词。
 *
 * @param text{string} 完整的上下文文本
 * @param cursorText{string} 光标前方或者后方的所有文字
 * @param position{number} 光标的位置
 * @param pattern{string} 基于光标的查找方向。after：查询光标后的单词，before查询光标前的单词。
 * @returns {Array<string>|undefined} 返回单词。如果光标位于句首或句尾，则返回 undefined。
 */
export function getCursorWord(text, cursorText, position, pattern) {
  if (text === '') {
    return;
  }

  if (position > text.length) {
    // 光标位置超出文本长度
    throw new Error('光标位置超出文本长度');
  }

  const after = pattern === 'after';
  if (position === (after ? text.length : 0)) {
    return;
  }

  if (/^[A-Za-z\s.,!?]+$/.test(text)) {
    return getCursorEnglishWord(text, position);
  }

  const words = cursorText.match(/[a-zA-Z]+/g);
  if (words) {
    return [after ? words[0] : words.at(-1)];
  }
  return [after ? text.slice(position) : text.slice(0, position)];
}
