import { Component, OnInit, OnDestroy, ViewEncapsulation } from "@angular/core";
import Chart from "chart.js/auto";
import { NgbCollapseModule } from "@ng-bootstrap/ng-bootstrap";
import { NgIf } from "@angular/common";
import { FooterComponent } from "@/app/shared/footer/footer.component";
import { HeaderComponent } from "@/app/shared/header/header.component";

@Component({
  selector: "app-questions",
  templateUrl: "questions.component.html",
  styleUrls: ["../../../styles-landing.scss"],
  encapsulation: ViewEncapsulation.None,
  imports: [NgbCollapseModule, NgIf, FooterComponent, HeaderComponent],
})
export class QuestionsComponent implements OnInit, OnDestroy {
  ngOnInit() {}
  ngOnDestroy() {}
}
