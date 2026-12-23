/**
 * Transforma o conteúdo da área de escrita no HTML que será guardado: remove
 * marcas usadas só no editor e troca o CSS criado pelo navegador por atributos
 * que os sanitizadores do site aceitam.
 */
export function serializeEditor(root: HTMLElement): string {
  const copy = root.cloneNode(true) as HTMLElement;
  for (const element of copy.querySelectorAll<HTMLElement>("*")) {
    element.removeAttribute("contenteditable");
    element.removeAttribute("data-selected");
    const align = element.style?.textAlign;
    if (align === "center" || align === "right")
      element.setAttribute("align", align);
    else if (align) element.removeAttribute("align");
    element.removeAttribute("style");
  }
  // Parágrafo vazio no fim existe só para continuar escrevendo após uma foto.
  while (
    copy.lastElementChild?.tagName === "P" &&
    copy.lastChild === copy.lastElementChild &&
    !copy.lastElementChild.textContent?.trim() &&
    !copy.lastElementChild.querySelector("img")
  )
    copy.lastElementChild.remove();
  return copy.innerHTML;
}

/** Fotos e vídeos se comportam como uma peça só dentro do texto. */
export function lockFigures(root: HTMLElement) {
  for (const figure of root.querySelectorAll("figure"))
    figure.setAttribute("contenteditable", "false");
}

/** Insere uma foto ou vídeo depois do parágrafo em que está o cursor. */
export function insertFigure(
  root: HTMLElement,
  html: string,
  range: Range | null,
) {
  const holder = document.createElement("div");
  holder.innerHTML = html;
  const figure = holder.firstElementChild!;
  let block: Node | null =
    range && root.contains(range.endContainer) ? range.endContainer : null;
  while (block && block !== root && block.parentNode !== root)
    block = block.parentNode;
  if (block === root) block = root.childNodes[range!.endOffset - 1] ?? null;
  if (block) root.insertBefore(figure, block.nextSibling);
  else root.append(figure);
  lockFigures(root);
  let next = figure.nextElementSibling;
  if (!next || next.tagName === "FIGURE") {
    next = document.createElement("p");
    next.append(document.createElement("br"));
    figure.after(next);
  }
  const caret = document.createRange();
  caret.setStart(next, 0);
  caret.collapse(true);
  return caret;
}
