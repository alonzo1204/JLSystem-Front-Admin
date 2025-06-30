import { Component, EventEmitter, Input, type OnInit, Output } from '@angular/core'
import {
  DROPZONE_CONFIG,
  DropzoneConfigInterface,
  DropzoneModule,
} from 'ngx-dropzone-wrapper'
import { environment } from '@environment/environments';

export type UploadedFile = {
  file: File;
  name: string;
  size: number;
  type: string;
  dataURL?: string;
}

const DEFAULT_DROPZONE_CONFIG: DropzoneConfigInterface = {
  // Change this to your upload POST address:
  url: `${environment.apiUrl}/military-units/upload`,
  maxFilesize: 50,
  acceptedFiles: 'image/*',
}

@Component({
  selector: 'FileUploader',
  standalone: true,
  imports: [DropzoneModule],
  template: ` <dropzone
    class="dropzone"
    [config]="dropzoneConfig"
    [message]="dropzone"
    (success)="onUploadSuccess($event)"
  ></dropzone>

  @if (showPreview && uploadedFiles) {
    <div class="dropzone-previews mt-3" id="file-previews">
      @for (file of uploadedFiles; track $index) {
        <div
          class="card mt-1 mb-0 shadow-none border dz-processing dz-success dz-complete dz-image-preview"
        >
          <div class="p-2">
            <div class="row align-items-center">
              <div class="col-auto">
                <img
                  data-dz-thumbnail=""
                  [src]="file.dataURL"
                  class="avatar-sm rounded bg-light"
                />
              </div>
              <div class="col ps-0">
                <a href="javascript:void(0);" class="text-muted fw-bold">{{
                    file.name
                  }}</a>
                <p class="mb-0" data-dz-size="">
                  <strong>{{ file.size }}</strong> KB
                </p>
              </div>
              <div class="col-auto">
                <button type="button" class="btn btn-danger btn-sm">Eliminar</button>
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  }`,
  providers: [
    {
      provide: DROPZONE_CONFIG,
      useValue: DEFAULT_DROPZONE_CONFIG,
    },
  ],
})
export class FileUploaderComponent implements OnInit {
  @Input() showPreview: boolean = false
  @Input() maxFiles: number = 1;

  @Output() fileUploaded = new EventEmitter<UploadedFile>();
  @Output() filesUploaded = new EventEmitter<UploadedFile[]>();
  @Output() fileSelected = new EventEmitter<boolean>();

  uploadedFiles: UploadedFile[] = []
  uploadedFile: UploadedFile | null = null;

  dropzoneConfig: DropzoneConfigInterface = {
    url: 'https://httpbin.org/post',
    maxFilesize: 50,
    clickable: true,
    addRemoveLinks: true,
    maxFiles: 1,
  }

  dropzone = `<div class="dz-message needsclick">
                                <i class="ri-upload-cloud-2-line h1 text-muted"></i>
                                <h3>Drop files here or click to upload.</h3>
                                <span class="text-muted fs-13">(This is just a demo dropzone. Selected files are
                                    <strong>not</strong> actually uploaded.)</span>
                            </div>`

  ngOnInit(): void {
    this.dropzoneConfig.maxFiles = this.maxFiles;

    if (this.showPreview == true) {
      this.dropzoneConfig.previewsContainer = false
    }
  }

  getFilePreview(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);

      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  }

  onUploadSuccess(event: any) {
    let files: File[] = [];

    if (!event) return;

    if (Array.isArray(event)) {
      // Aquí asumimos que cada elemento tiene propiedad 'file' que es File
      files = event
        .map((e: any) => e.file as File || e as File)
        .filter((f: any) => f instanceof File);
    } else if (event.file && event.file instanceof File) {
      files = [event.file as File];
    } else if (event instanceof File) {
      files = [event as File];
    } else {
      console.warn('Evento no esperado en onUploadSuccess:', event);
      return;
    }

    const filePromises = files.map(file =>
      this.getFilePreview(file).then(preview => ({
        file,
        name: file.name,
        size: file.size,
        type: file.type,
        dataURL: preview
      }))
    );

    Promise.all(filePromises).then(uploadedFiles => {
      if (this.maxFiles === 1 && uploadedFiles.length === 1) {
        this.fileUploaded.emit(uploadedFiles[0]);
      } else {
        this.filesUploaded.emit(uploadedFiles);
      }
    }).catch(err => console.error('Error en vista previa de archivos:', err));
  }




}
