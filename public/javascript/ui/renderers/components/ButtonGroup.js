import Component from "../../Component.js";

export default class ButtonGroup extends Component {
	constructor(buttons, states) {
		super({ buttons, states });
	}

	/**
	 * Build the local traversal controls and retain direct references to their buttons.
	 *
	 * @returns {DocumentFragment} The controls fragment.
	 */
	composeComponent(data) {
		//HTML template
		const fragment = this.html`
            <div class="button-group">
                ${data.buttons}
            </div>
        `;

		//assign states
		this.states = new Set(data.states);

		return fragment;
	}

	setState(state) {
		for (const buttonState of state.buttons) {
			const button = buttonState.button;
			buttonState.visible ? showElement(button) : hideElement(button);
			buttonState.disabled ? disableElement(button) : enableElement(button);
		}

		function showElement(element) {
			element.style.removeProperty("display");
		}

		function hideElement(element) {
			element.style.display = "none";
		}

		function enableElement(element) {
			element.removeAttribute("disabled");
		}

		function disableElement(element) {
			element.disabled = true;
		}
	}
}

export class ButtonState {
	/** @type {ButtonDisplayProperties} */
	defaultButtonState = new ButtonDisplayProperties({ button: undefined, disabled: true, visible: false });
	/** @type {Map<HTMLElement, ButtonDisplayProperties>} */
	buttonStates;

	constructor(buttons, { active, disabled, hidden }) {
		this.buttonStates = new Map(
			buttons.map((button) => [
				button,
				new ButtonDisplayProperties({
					button,
					disabled: defaultButtonState.disabled,
					visible: defaultButtonState.visible,
				}),
			]),
		);
		for (const button of active) {
			const buttonState = this.buttons.get(button);
			buttonState.visible = true;
			buttonState.disabled = false;
		}
		for (const button of disabled) {
			const buttonState = this.buttons.get(button);
			buttonState.visible = true;
			buttonState.disabled = true;
		}
		for (const button of hidden) {
			const buttonState = this.buttons.get(button);
			buttonState.visible = false;
			buttonState.disabled = false;
		}
	}
}

export class ButtonDisplayProperties {
	/** button component/node */
	button = undefined;
	/** @type {boolean} */
	disabled = false;
	/** @type {boolean} */
	visible = true;
	constructor({ button = undefined, disabled = false, visible = true } = {}) {
		this.button = button ?? undefined;
		this.disabled = disabled ?? this.disabled;
		this.visible = visible ?? this.visible;
	}
}
