/**
 * A primitive value that can be converted to a string.
 * @typedef {string | number | boolean | bigint | undefined} Stringable
 */

/**
 * An object that is or contains a Node element
 * @typedef {Node | Component} ContentElement
 */

/**
 * A value or collection of content values.
 * @typedef {ContentElement | Stringable} HTMLParsableContent
 */

/**
 * A value or collection of HTML-parsable content.
 * @typedef {HTMLParsableContent | Array<HTMLParsableContent>} Contents
 */

/**
 * A collection of HTML-parsable content.
 *
 * This type allows passing several content collections:
 * - `HTMLParsableContent` allows single values of HTML-parsable content.
 * - `Array<HTMLParsableContent>` covers arrays of HTML-parsable content.
 * - `Iterable<HTMLParsableContent>` covers any iterable structure of HTML-parsable content.
 * - `Map<unknown, HTMLParsableContent>` and `Record<string, HTMLParsableContent>` support keyed collections.
 *
 * @typedef { HTMLParsableContent | Array<HTMLParsableContent> | Iterable<HTMLParsableContent>
 * 	| Map<unknown, HTMLParsableContent>
 * 	| Record<string, HTMLParsableContent>
 * } ContentCollection
 */

/**
 * A styleable Element class (such as HTMLElement or SVGElement).
 * @typedef {Element & { style: CSSStyleProperties }} StyleableElement
 */

const HIDDEN_STATE = "hidden";

export default class Component {
	displayStyles = new Map();
	constructor(data) {
		const fragment = this.#createDomFragment(data);

		if (!(fragment instanceof DocumentFragment)) {
			throw new TypeError("Component template must return a DocumentFragment.");
		}

		if (fragment.children.length === 0) {
			throw new TypeError("Component template does not contain any root elements.");
		}

		this.elements = [...fragment.children];
		this.element = this.elements[0];

		this.element.script = this;

		/** @type {WeakMap<StyleableElement, {value: string, priority: string}>} */
		this.displayStyles = new WeakMap();

		/** @type {boolean} */
		this.hidden = false;
	}

	#createDomFragment(data) {
		const component = this.composeComponent(data);
		const fragment = this.normalizeToDocumentFragment(component);

		return fragment;
	}

	composeComponent() {
		throw new TypeError(`Missing implementation of constructComponent function in ${this.constructor.name}.`);
	}

	/** Normalizes a component or DOM node into a DocumentFragment.
	 *
	 * @param { Node | Component } node - The DOM node or component to normalize.
	 * @returns { DocumentFragment } The normalized document fragment.
	 * @throws { TypeError } If the provided value cannot be normalized into a DocumentFragment.
	 */
	normalizeToDocumentFragment(node) {
		if (node instanceof DocumentFragment) {
			return node;
		}

		if (node instanceof Component) {
			node = node.element;
		}
		if (node instanceof Node) {
			const fragment = document.createDocumentFragment();
			fragment.appendChild(node);
			return fragment;
		}

		throw new TypeError(`Cannot parse ${node} as DocumentFragment`);
	}

	html(strings, ...values) {
		const template = document.createElement("template");
		const placeholderTag = "component-placeholder";

		let htmlString = "";
		const placeHolders = new Map();

		let id = 0;

		for (const [index, string] of strings.entries()) {
			htmlString += string;

			if (!(index < values.length)) break;

			htmlString += normalize(values[index]);
		}

		template.innerHTML = htmlString;
		const fragment = template.content;

		//insert nodes and components for placeholders
		for (const [id, content] of placeHolders) {
			const placeholder = fragment.querySelector(`${placeholderTag}[data-id="${id}"]`);

			placeholder.replaceWith(content instanceof Node ? content : content.element);
		}

		return fragment;

		function addPlaceholder(value) {
			placeHolders.set(id, value);
			return `<${placeholderTag} data-id="${id++}"></${placeholderTag}>`;
		}

		function normalize(value) {
			if (value === undefined) {
				console.warn("Undefined value at HTML template interpolation.");
				return "";
			}
			if (Array.isArray(value)) {
				return value.map((val) => normalize(val)).join("");
			}
			if (value instanceof Component || value instanceof Node) {
				return addPlaceholder(value);
			}

			return value;
		}
	}

	/**
	 * Hides the entire component.
	 */
	hide() {
		this.hidden = true;

		for (const element of this.elements) {
			// Preserve individually hidden elements.
			if (element.hasAttribute("hidden")) continue;

			this.hideElement(element, HIDDEN_STATE);
		}
	}

	/**
	 * Hides an individual element.
	 *
	 * @param {StyleableElement} element
	 */
	hideElement(element, hiddenState = "") {
		storeDisplayStyle(element, this.displayStyles);

		element.setAttribute("hidden", hiddenState);
		element.style.setProperty("display", "none", "important");

		return;
		/**
		 * Stores an element's original inline display declaration.
		 *
		 * @param {StyleableElement} element
		 */
		function storeDisplayStyle(element, displayStyles) {
			if (displayStyles.has(element)) return;

			displayStyles.set(element, {
				value: element.style.getPropertyValue("display"),
				priority: element.style.getPropertyPriority("display"),
			});
		}
	}

	/**
	 * Shows the entire component.
	 */
	show() {
		this.hidden = false;

		for (const element of this.elements) {
			// Only restore elements hidden by the component.
			if (element.getAttribute("hidden") !== HIDDEN_STATE) continue;

			this.showElement(element);
		}
	}

	/** Restores an element's original inline display declaration.
	 *
	 * @param {StyleableElement} element
	 */
	showElement(element) {
		const hiddenState = element.getAttribute("hidden");
		if (hiddenState === null) return;

		if (this.hidden) {
			element.setAttribute("hidden", HIDDEN_STATE);
			return;
		}

		element.removeAttribute("hidden");
		restoreDisplay(element, this.displayStyles);

		return;

		/**
		 * Restores an element's original inline display declaration.
		 *
		 * @param {StyleableElement} element
		 */
		function restoreDisplay(element, displayStyles) {
			const original = displayStyles.get(element);

			if (!original) return;

			if (original.value) {
				element.style.setProperty("display", original.value, original.priority);
			} else {
				element.style.removeProperty("display");
			}

			displayStyles.delete(element);
		}
	}
}
