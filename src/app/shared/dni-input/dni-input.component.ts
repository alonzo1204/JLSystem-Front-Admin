import { Component, ElementRef, booleanAttribute, forwardRef, input, signal, viewChild } from "@angular/core";
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from "@angular/forms";

export const DNI_LENGTH = 8;

/** Casillas del DNI. Es un solo campo de texto: se puede pegar y autocompletar */
@Component({
  selector: "app-dni-input",
  standalone: true,
  template: `
    <div class="dni" [class.is-full]="value().length === slots.length" [class.is-invalid]="invalid()">
      <label [for]="inputId()">DNI <small>obligatorio</small></label>
      <div class="box">
        <input
          #field
          [id]="inputId()"
          [value]="value()"
          [disabled]="disabled()"
          type="text"
          inputmode="numeric"
          autocomplete="off"
          required
          [attr.maxlength]="slots.length + 4"
          [attr.aria-invalid]="invalid()"
          [attr.aria-describedby]="inputId() + '-help'"
          (input)="onInput()"
          (focus)="focused.set(true)"
          (blur)="onBlur()"
          (select)="caretToEnd()"
          (click)="caretToEnd()"
        />
        <div class="slots" aria-hidden="true">
          @for (slot of slots; track slot) {
            <span
              [class.is-filled]="slot < value().length"
              [class.is-next]="focused() && slot === min(value().length)"
              >{{ value()[slot] }}</span
            >
          }
        </div>
      </div>
      <p [id]="inputId() + '-help'">
        <ng-content />
      </p>
    </div>
  `,
  styleUrl: "./dni-input.component.scss",
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DniInputComponent),
      multi: true,
    },
  ],
})
export class DniInputComponent implements ControlValueAccessor {
  readonly inputId = input("dni");
  readonly invalid = input(false, { transform: booleanAttribute });

  readonly value = signal("");
  readonly focused = signal(false);
  readonly disabled = signal(false);
  readonly slots = Array.from({ length: DNI_LENGTH }, (_, i) => i);

  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>("field");
  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  min(length: number): number {
    return Math.min(length, DNI_LENGTH - 1);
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

  /** El cursor no se ve en las casillas: siempre se escribe al final */
  caretToEnd(): void {
    const input = this.field().nativeElement;
    if (input.selectionStart === input.selectionEnd) {
      input.setSelectionRange(input.value.length, input.value.length);
    }
  }

  focus(): void {
    this.field().nativeElement.focus();
  }

  writeValue(value: unknown): void {
    this.value.set(this.clean(value));
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled.set(disabled);
  }

  private clean(value: unknown): string {
    return String(value ?? "").replace(/\D/g, "").slice(0, DNI_LENGTH);
  }
}
