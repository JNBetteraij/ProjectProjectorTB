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
	}

	composeComponent() {
		throw new TypeError(`Missing implementation of constructComponent function in ${this.constructor.name}.`);
	}

	#createDomFragment(data) {
		const component = this.composeComponent(data);
		const fragment = this.normalizeToDocumentFragment(component);

		return fragment;
	}

	/** Normalizes a component or DOM node into a DocumentFragment.
	 *
	 * @param {Node|Component} node - The DOM node or component to normalize.
	 * @returns {DocumentFragment} The normalized document fragment.
	 * @throws {TypeError} If the provided value cannot be normalized into a DocumentFragment.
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

	hide() {
		for (const element of this.elements) {
			this.hideElement(element);
		}
	}
	hideElement(element) {
		//check if inline style exists
		if (element.style.display) {
			const oldStyles = this.displayStyles.get(element) ?? [];
			oldStyles.push(element.style.display);
			this.displayStyles.set(element, oldStyles);
		}
		element.style.display = "none";
	}

	show() {
		for (const element of this.elements) {
			this.showElement(element);
		}
	}
	showElement(element) {
		//fetch old inline display style if it exists
		const oldStyle = this.displayStyles.get(element)?.pop();
		if (oldStyle) {
			element.style.display = oldStyle;
		} else {
			element.style.removeProperty("display");
		}
	}
}
