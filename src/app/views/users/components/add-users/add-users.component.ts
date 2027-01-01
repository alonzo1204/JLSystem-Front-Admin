import {
  Component,
  EventEmitter,
  Input,
  OnInit,
  Output,
  TemplateRef,
  ViewChild
} from '@angular/core';

import {
  NgForOf,
  NgIf
} from '@angular/common';

import {
  FormsModule
} from '@angular/forms';

import {
  NgbActiveModal,
  NgbModal
} from '@ng-bootstrap/ng-bootstrap';

import {
  User
} from '@/app/models/user.model';

import {
  Event
} from '@/app/models/event.model';

import {
  UserService
} from '@core/services/user.service';


type SubscriptionBenefitMode =
  'NONE' |
  'FORCE';


@Component({
  selector:
    'app-add-user',

  standalone:
    true,

  imports: [
    FormsModule,
    NgIf,
    NgForOf
  ],

  templateUrl:
    './add-users.component.html',

  styleUrls: [
    './add-users.component.scss'
  ]
})
export class AddUserComponent
  implements OnInit {

  @Input()
  events: Event[] = [];

  @Input()
  preselectedEventId!: number;

  @Output()
  userAdded =
    new EventEmitter<void>();

  @ViewChild('addSuccessModal')
  addSuccessModal!:
    TemplateRef<any>;


  /* =====================================================
     USER
  ===================================================== */

  newUser: User =
    {} as User;


  /* =====================================================
     FORM
  ===================================================== */

  showValidation =
    false;

  saving =
    false;


  /* =====================================================
     MODO BENEFICIO
  ===================================================== */

  benefitMode:
    SubscriptionBenefitMode =
    'NONE';


  lastSubmittedBenefitMode:
    SubscriptionBenefitMode =
    'NONE';


  constructor(
    private userService:
      UserService,

    private modalService:
      NgbModal,

    public activeModal:
      NgbActiveModal
  ) { }


  /* =====================================================
     INIT
  ===================================================== */

  ngOnInit(): void {

    this.newUser.status =
      false;

    this.newUser.eventId =
      this.preselectedEventId;

    this.newUser.email =
      null as any;

    this.newUser.location =
      'Lima - Lima - Lima';

    /*
     * Por seguridad:
     *
     * una transacción administrativa
     * comienza SIN beneficio.
     *
     * El administrador debe seleccionar
     * expresamente "Con beneficio".
     */
    this.benefitMode =
      'NONE';
  }


  /* =====================================================
     CAMBIAR MODO
  ===================================================== */

  setBenefitMode(
    mode:
      SubscriptionBenefitMode
  ): void {

    this.benefitMode =
      mode;
  }


  /** El correo es opcional, pero si se escribe debe ser válido */
  get emailInvalid(): boolean {
    const email = this.newUser.email?.trim();
    return !!email && !/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(email);
  }

  /* =====================================================
     VALIDACIÓN
  ===================================================== */

  private isFormValid():
    boolean {

    const {
      firstName,
      dni,
      phone,
      amountPaid,
      eventId
    } =
      this.newUser;

    if (
      this.emailInvalid
    ) {
      return false;
    }

    if (
      !firstName?.trim()
    ) {
      return false;
    }

    if (
      !dni?.trim()
    ) {
      return false;
    }

    if (
      !phone?.trim()
    ) {
      return false;
    }

    if (
      !eventId
    ) {
      return false;
    }

    if (
      amountPaid == null ||
      Number(amountPaid) <= 0
    ) {
      return false;
    }

    return true;
  }


  /* =====================================================
     SUBMIT
  ===================================================== */

  submit(): void {

    if (
      this.saving
    ) {
      return;
    }

    this.showValidation =
      true;


    if (
      !this.isFormValid()
    ) {
      return;
    }


    /* ===================================================
       NORMALIZAR DATOS
    =================================================== */

    this.newUser.email =
      this.newUser.email
        ?.trim() ||
      null as any;


    this.newUser.firstName =
      this.newUser.firstName
        ?.trim() ||
      '';


    /*
     * Mantengo tu comportamiento actual.
     */
    this.newUser.lastName =
      this.newUser.firstName;


    this.newUser.dni =
      this.newUser.dni
        ?.trim() ||
      '';


    this.newUser.phone =
      this.newUser.phone
        ?.trim() ||
      '';


    this.newUser.location =
      'Lima';


    /* ===================================================
       PAYLOAD
       
       No modificamos necesariamente tu interface User.
       
       Creamos un payload extendido.
    =================================================== */

    const payload = {
      ...this.newUser,

      /*
       * NONE:
       * esta compra NO debe recibir bonus.
       *
       * FORCE:
       * esta compra DEBE intentar recibir
       * el beneficio de suscripción.
       */
      subscriptionBenefitMode:
        this.benefitMode
    };


    this.lastSubmittedBenefitMode =
      this.benefitMode;


    this.saving =
      true;


    /* ===================================================
       API
    =================================================== */

    this.userService
      .createUser(
        payload as any
      )
      .subscribe({

        next: () => {

          this.saving =
            false;

          this.userAdded.emit();


          /*
           * Primero cerramos
           * el modal principal.
           */
          this.activeModal.close();


          /*
           * Luego mostramos
           * confirmación.
           */
          this.modalService.open(
            this.addSuccessModal,
            {
              centered:
                true
            }
          );
        },


        error: err => {

          this.saving =
            false;

          console.error(
            'Error al agregar usuario:',
            err
          );


          const backendMessage =
            err?.error?.details ||
            err?.error?.error ||
            null;


          alert(
            backendMessage ||
            (
              'Error al agregar el usuario. ' +
              'Intente nuevamente.'
            )
          );
        }

      });
  }
}