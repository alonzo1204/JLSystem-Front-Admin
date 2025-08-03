import { Component, OnInit, ViewChild } from "@angular/core";
import { RaffleNumberService } from "@core/services/raffleNumber.service";
import { EventService } from "@core/services/event.service";
import {
  GenerateRaffleNumbersRequest,
  GenerateRaffleNumbersResponse,
  GroupedTickets,
} from "@/app/models/raffleNumber.model";
import { Event } from "@/app/models/event.model";
import { FormsModule } from "@angular/forms";
import { NgForOf, NgIf } from "@angular/common";
import { NgbModal } from "@ng-bootstrap/ng-bootstrap";

@Component({
  selector: "app-ticket-generator",
  templateUrl: "./ticketGenerator.component.html",
  imports: [FormsModule, NgIf, NgForOf],
  styleUrls: ["./ticketGenerator.component.scss"],
})
export class TicketGeneratorComponent implements OnInit {
  events: Event[] = [];
  selectedEventId: number | null = null;
  numbersPerTicket: number = 0;
  hasMinimumForRaffle = false;

  isLoading = false;
  result: GenerateRaffleNumbersResponse | null = null;

  groupedTickets: GroupedTickets[] = [];

  @ViewChild("generateSuccessModal") generateSuccessModal: any;

  constructor(
    private raffleService: RaffleNumberService,
    private eventService: EventService,
    private modalService: NgbModal
  ) {}

  ngOnInit(): void {
    this.eventService.getEventList().subscribe({
      next: (res) => {
        this.events = res;

        if (this.events.length > 0) {
          this.selectedEventId = this.events[0]?.id ?? null;
          this.onEventChange();
        }
      },
      error: (err) => console.error("Error al cargar eventos:", err),
    });
  }

  generate(): void {
    if (!this.selectedEventId) return;

    this.isLoading = true;
    const payload = {
      eventId: this.selectedEventId,
      numbersPerTicket: this.numbersPerTicket,
    };

    this.raffleService.generateRaffleNumbers(payload).subscribe({
      next: (res) => {
        this.result = res;
        this.isLoading = false;

        this.loadRaffleNumbers(this.selectedEventId!);

        // Mostrar modal de éxito
        this.modalService.open(this.generateSuccessModal, {
          centered: true,
          size: "md",
        });
      },
      error: (err) => {
        console.error("Error al generar:", err);
        this.isLoading = false;
      },
    });
  }

  onEventChange(): void {
    const selectedId = Number(this.selectedEventId);
    const selected = this.events.find((e) => e.id === selectedId);

    if (selected && selected.ticketsPerSlot != null) {
      this.numbersPerTicket = selected.ticketsPerSlot;
      this.result = null;
      this.loadRaffleNumbers(selectedId);
      this.checkIfHasMinimum(selectedId); //
    }
  }

  checkIfHasMinimum(eventId: number): void {
    this.eventService.getAvailableTickets(eventId).subscribe({
      next: (res) => {
        const totalNumbers = res.vendidos * res.ticketsPerSlot;
        this.hasMinimumForRaffle = totalNumbers >= 260;
      },
      error: (err) => {
        console.error("Error al verificar mínimo:", err);
        this.hasMinimumForRaffle = false;
      },
    });
  }

  loadRaffleNumbers(eventId: number) {
    this.raffleService.getRaffleNumbers(eventId).subscribe({
      next: (res) => {
        const grouped: { [dni: string]: GroupedTickets } = {};

        for (const item of res.numbers) {
          if (!grouped[item.dni]) {
            grouped[item.dni] = {
              dni: item.dni,
              name: item.name,
              code: item.code,
              numbers: [],
            };
          }

          grouped[item.dni].numbers.push(item.number);
        }

        this.groupedTickets = Object.values(grouped);
      },
      error: (err) => console.error("Error al agrupar tickets:", err),
    });
  }

  downloadRaffleExcel(): void {
    if (!this.selectedEventId) return;
    this.raffleService.downloadRaffleNumbersExcel(this.selectedEventId);
  }
}
