import Component from "../../Component.js";

/**
 * @typedef {object} ButtonAttributes
 * @property {string} [type="button"] button type.
 * @property {boolean} [disabled=false] Whether the button starts disabled.
 */

/** A button with configurable native attributes and content. */
export default class Button extends Component {
	/**
	 * @param {import("../../Component.js").Content} [slot] Button content.
	 * @param {{ attributes?: ButtonAttributes }} [properties] Button attributes.
	 */
	constructor(slot, { attributes } = {}) {
		super({ slot, attributes });
	}

	/** Compose the button component with the provided markup.
	 *
	 * @param {{ slot?: import("../../Component.js").Content, attributes?: ButtonAttributes }} [props={}] Button content and attributes.
	 * @returns {DocumentFragment} The button fragment.
	 */
	composeComponent(props = {}) {
		const attributes = props.attributes;
		const type = attributes.type ?? "button";
		const disabled = attributes.disabled ? "disabled" : "";

		const fragment = this.html`
			<button
				type="${type}"
				${disabled}
			>
				${props.slot}
			</button>
		`;

		return fragment;
	}
}
