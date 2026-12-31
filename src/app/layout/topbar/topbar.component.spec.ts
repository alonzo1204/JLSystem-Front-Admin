import { ComponentFixture, TestBed } from '@angular/core/testing'
import { TESTING_PROVIDERS } from "@/app/testing-providers";

import { TopbarComponent } from './topbar.component'

describe('TopbarComponent', () => {
  let component: TopbarComponent
  let fixture: ComponentFixture<TopbarComponent>

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TopbarComponent],
      providers: TESTING_PROVIDERS,
    }).compileComponents()

    fixture = TestBed.createComponent(TopbarComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })
})
