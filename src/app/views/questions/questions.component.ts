import { Component, OnInit, OnDestroy, ViewEncapsulation } from "@angular/core";
import Chart from "chart.js/auto";
import { RouterLink } from "@angular/router";
import { NgbCollapseModule } from "@ng-bootstrap/ng-bootstrap";
import { NgForOf, NgIf } from "@angular/common";

@Component({
  selector: "app-questions",
  templateUrl: "questions.component.html",
    styleUrls: ["../../../styles-landing.scss"],
  encapsulation: ViewEncapsulation.None,
  imports: [RouterLink, NgbCollapseModule, NgIf, NgForOf],
})
export class QuestionsComponent implements OnInit, OnDestroy {
  ngOnInit() {}
  ngOnDestroy() {}
}
