import { Component, OnInit } from '@angular/core';
import {
  FormBuilder,
  Validators,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  FormArray
} from '@angular/forms';

import { AppointmentService } from '../../../services/appointment';
import { CommonModule } from '@angular/common';
import { finalize } from 'rxjs/operators';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-booking-form',
  standalone: true,
  templateUrl: './booking-form.html',
  imports: [FormsModule, CommonModule, ReactiveFormsModule]
})
export class BookingForm implements OnInit {

  isSubmitting = false;
  successMsg = false;

  bookingForm!: FormGroup;

  timeSlots: string[] = [
    '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM',
    '11:00 AM', '11:30 AM', '12:00 PM', '12:30 PM',
    '01:00 PM', '01:30 PM', '02:00 PM', '02:30 PM',
    '03:00 PM', '03:30 PM', '04:00 PM', '04:30 PM',
    '05:00 PM', '05:30 PM', '06:00 PM', '06:30 PM',
    '07:00 PM'
  ];

  constructor(
    private fb: FormBuilder,
    private appointmentService: AppointmentService,
    private route: ActivatedRoute
  ) {

    this.bookingForm = this.fb.group({
      firstName: [
        '',
        [
          Validators.required,
          Validators.minLength(3)
        ]
      ],

      lastName: [
        '',
        Validators.required
      ],

      email: [
        '',
        [
          Validators.required,
          Validators.email
        ]
      ],

      phone: [
        '',
        [
          Validators.required,
          Validators.pattern(/^[0-9]{10}$/)
        ]
      ],

      appointmentDate: [
        '',
        Validators.required
      ],

      appointmentTime: [
        '',
        Validators.required
      ],

      service: this.fb.array([])
    });
  }

  ngOnInit(): void {

    this.loadServicesFromCart();

    this.route.queryParams.subscribe(params => {

      const service = params['service'];

      if (service) {

        this.serviceArray.clear();

        this.serviceArray.push(
          this.fb.control(service)
        );
      }
    });
  }

  // =========================
  // GET SERVICE ARRAY
  // =========================

  get serviceArray(): FormArray {

    return this.bookingForm.get('service') as FormArray;
  }

  // =========================
  // PHONE INPUT VALIDATION
  // =========================

  onPhoneInput(event: Event): void {

    const input = event.target as HTMLInputElement;

    // Allow only numbers
    let value = input.value.replace(/[^0-9]/g, '');

    // Limit to 10 digits
    value = value.slice(0, 10);

    input.value = value;

    this.bookingForm.get('phone')?.setValue(value, {
      emitEvent: false
    });
  }

  // =========================
  // SERVICE CHECKBOX
  // =========================

  onServiceChange(event: any): void {

    const value = event.target.value;
    const checked = event.target.checked;

    const services = this.serviceArray.value as string[];

    // Add service
    if (checked && !services.includes(value)) {

      this.serviceArray.push(
        this.fb.control(value)
      );
    }

    // Remove service
    if (!checked) {

      const index = services.indexOf(value);

      if (index !== -1) {

        this.serviceArray.removeAt(index);
      }
    }

    this.serviceArray.markAsUntouched();
  }

  // =========================
  // PREPARE PAYLOAD
  // =========================

  private preparePayload(data: any) {

    return {
      ...data,

      // Convert array to string
      service: data.service.join(', ')
    };
  }

  // =========================
  // SUBMIT FORM
  // =========================

  submitForm(): void {

    if (this.bookingForm.invalid) {

      this.bookingForm.markAllAsTouched();

      return;
    }

    this.isSubmitting = true;
    this.successMsg = false;

    const payload = this.preparePayload(
      this.bookingForm.value
    );

    this.appointmentService
      .bookAppointment(payload)

      .pipe(
        finalize(() => {

          // Stop loader always
          this.isSubmitting = false;
        })
      )

      .subscribe({

        next: () => {

          // Show success message
          this.successMsg = true;

          // Reset form
          this.bookingForm.reset();

          // Clear services
          this.serviceArray.clear();

          // Hide message after 4 sec
          setTimeout(() => {

            this.successMsg = false;

          }, 4000);
        },

        error: (error) => {

          console.error(error);

          alert(
            'Failed to book appointment. Please try again.'
          );
        }
      });
  }

  // =========================
  // LOAD SERVICES FROM CART
  // =========================

  loadServicesFromCart(): void {

    const savedCart = localStorage.getItem('cart');

    if (!savedCart) return;

    const cartItems = JSON.parse(savedCart);

    const servicesFromCart = cartItems.map(
      (item: any) => item.name
    );

    this.serviceArray.clear();

    servicesFromCart.forEach(
      (service: string) => {

        this.serviceArray.push(
          this.fb.control(service)
        );
      }
    );
  }

}