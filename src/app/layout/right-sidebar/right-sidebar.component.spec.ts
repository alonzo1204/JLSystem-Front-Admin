import { ComponentFixture, TestBed } from '@angular/core/testing'
import { TESTING_PROVIDERS } from "@/app/testing-providers";

import { RightSidebarComponent } from './right-sidebar.component'

describe('RightSidebarComponent', () => {
  let component: RightSidebarComponent
  let fixture: ComponentFixture<RightSidebarComponent>

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RightSidebarComponent],
      providers: TESTING_PROVIDERS,
    }).compileComponents()

    fixture = TestBed.createComponent(RightSidebarComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })
})
