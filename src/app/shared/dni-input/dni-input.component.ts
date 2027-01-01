import {
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  forwardRef,
  input,
  signal,
  viewChild,
} from "@angular/core";
import {
  AbstractControl,
  ControlValueAccessor,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ValidationErrors,
  Validator,
} from "@angular/forms";

type DocumentType = "DNI" | "CE";

/** La misma regla que el formulario de compra: el número une la cuenta con sus tickets */
const DOCUMENTS = {
  DNI: {
    label: "DNI",
    name: "DNI",
    max: 8,
    pattern: /^\d{8}$/,
    hint: "Escribe los 8 dígitos de tu DNI.",
  },
  CE: {
    label: "Carné de extranjería",
    name: "carné",
    max: 12,
    pattern: /^\d{8,12}$/,
    hint: "Escribe el número de tu carné (8 a 12 dígitos), con los ceros del inicio.",
  },
};

/**
 * Documento obligatorio: DNI o carné de extranjería. Valida según el tipo
 * elegido. Las casillas del DNI son un solo campo: se puede pegar y autocompletar
 */
@Component({
  selector: "app-dni-input",
  standalone: true,
  template: `
    <div
      class="dni"
      [class.is-ce]="type() === 'CE'"
      [class.is-full]="complete()"
      [class.is-invalid]="invalid() || taken()"
    >
      <fieldset [disabled]="disabled()">
        <legend>Documento <small>obligatorio</small></legend>
        @for (option of types; track option) {
          <label class="type" [class.is-on]="type() === option">
            <input
              type="radio"
              [name]="inputId() + '-type'"
              [value]="option"
              [checked]="type() === option"
              (change)="choose(option)"
            />
            {{ documents[option].label }}
          </label>
        }
      </fieldset>

      <div class="box">
        <input
          #field
          class="number"
          [id]="inputId()"
          [value]="value()"
          [disabled]="disabled()"
          type="text"
          inputmode="numeric"
          autocomplete="off"
          required
          [attr.aria-label]="'Número de ' + document().label"
          [attr.placeholder]="type() === 'CE' ? 'Número de carné' : null"
          [attr.maxlength]="document().max + 4"
          [attr.aria-invalid]="invalid() || taken()"
          [attr.aria-describedby]="inputId() + '-help'"
          (input)="onInput()"
          (focus)="focused.set(true)"
          (blur)="onBlur()"
          (select)="caretToEnd()"
          (click)="caretToEnd()"
        />
        @if (type() === "DNI") {
          <div class="slots" aria-hidden="true">
            @for (slot of slots; track slot) {
              <span
                [class.is-filled]="slot < value().length"
                [class.is-next]="focused() && slot === min(value().length)"
                >{{ value()[slot] }}</span
              >
            }
          </div>
        }
      </div>
      <p [id]="inputId() + '-help'">{{ help() }}</p>
    </div>
  `,
  styleUrl: "./dni-input.component.scss",
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DniInputComponent),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => DniInputComponent),
      multi: true,
    },
  ],
})
export class DniInputComponent implements ControlValueAccessor, Validator {
  readonly inputId = input("dni");
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly taken = input(false, { transform: booleanAttribute });

  readonly documents = DOCUMENTS;
  readonly types: DocumentType[] = ["DNI", "CE"];
  readonly slots = Array.from({ length: DOCUMENTS.DNI.max }, (_, i) => i);

  readonly type = signal<DocumentType>("DNI");
  readonly value = signal("");
  readonly focused = signal(false);
  readonly disabled = signal(false);

  readonly document = computed(() => DOCUMENTS[this.type()]);
  readonly complete = computed(() => this.document().pattern.test(this.value()));
  readonly help = computed(() => {
    const { name, hint } = this.document();
    if (this.taken()) return `Ese ${name} ya tiene una cuenta.`;
    if (this.invalid()) return `${hint} Sin él no podemos crear tu cuenta.`;
    return `Con tu ${name} identificamos tus tickets y entregamos los premios. Después no se puede cambiar.`;
  });

  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>("field");
  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};
  private onValidatorChange: () => void = () => {};

  min(length: number): number {
    return Math.min(length, DOCUMENTS.DNI.max - 1);
  }

  /** Un número de carné recortado a 8 dígitos sería el DNI de otra persona: se empieza de nuevo */
  choose(type: DocumentType): void {
    this.type.set(type);
    this.field().nativeElement.value = "";
    this.value.set("");
    this.onChange("");
    this.onValidatorChange();
  }

  onInput(): void {
    const input = this.field().nativeElement;
    const clean = this.clean(input.value);
    input.value = clean;
    this.value.set(clean);
    this.onChange(clean);
  }

  onBlur(): void {
    this.focused.set(false);
    this.onTouched();
  }

  /** En las casillas del DNI el cursor no se ve: siempre se escribe al final */
  caretToEnd(): void {
    const input = this.field().nativeElement;
    if (this.type() === "DNI" && input.selectionStart === input.selectionEnd) {
      input.setSelectionRange(input.value.length, input.value.length);
    }
  }

  focus(): void {
    this.field().nativeElement.focus();
  }

  writeValue(value: unknown): void {
    if (String(value ?? "").length > DOCUMENTS.DNI.max) this.type.set("CE");
    this.value.set(this.clean(value));
  }

  validate(control: AbstractControl): ValidationErrors | null {
    return this.document().pattern.test(control.value ?? "") ? null : { document: true };
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled.set(disabled);
  }

  private clean(value: unknown): string {
    return String(value ?? "").replace(/\D/g, "").slice(0, this.document().max);
  }
}
