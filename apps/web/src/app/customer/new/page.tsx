'use client';

import { useState, FormEvent, ChangeEvent, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  CreateRequestSchema,
  type CreateRequestInput,
  type CreateRequestResponse,
} from '@escoramento/contracts';
import { validateFiles, type FileWithPreview } from '@/lib/validation';
import { api, ApiError } from '@/lib/api';
import { Button, Input, Textarea, FileUpload, Alert, Card, CardContent, CardHeader, Skeleton, SkeletonForm } from '@/components/ui';

interface FormErrors {
  name?: string;
  email?: string;
  phone?: string;
  description?: string;
  files?: string | string[];
  submit?: string;
}

const initialFormData: CreateRequestInput = {
  name: '',
  email: '',
  phone: '',
  description: '',
};

export default function NewRequestPage() {
  const router = useRouter();
  const [formData, setFormData] = useState<CreateRequestInput>(initialFormData);
  const [files, setFiles] = useState<FileWithPreview[]>([]);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Simulate initial load for skeleton
  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 300);
    return () => clearTimeout(timer);
  }, []);

  const validateField = (name: keyof CreateRequestInput, value: string) => {
    const fieldSchema = CreateRequestSchema.shape[name];
    const result = fieldSchema.safeParse(value);
    if (!result.success) {
      return result.error.errors[0]?.message || 'Invalid value';
    }
    return undefined;
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    // Clear error on change
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleFilesChange = (newFiles: FileWithPreview[]) => {
    setFiles(newFiles);
    if (errors.files) {
      setErrors((prev) => ({ ...prev, files: undefined }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    // Validate required fields
    Object.keys(formData).forEach((key) => {
      const error = validateField(key as keyof CreateRequestInput, formData[key as keyof CreateRequestInput]);
      if (error) newErrors[key as keyof FormErrors] = error;
    });

    // Validate files
    const fileValidation = validateFiles(files);
    if (!fileValidation.valid) {
      newErrors.files = fileValidation.errors;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);

    if (!validateForm()) return;

    setIsSubmitting(true);

    try {
      const formDataToSend = new FormData();
      formDataToSend.append('name', formData.name);
      formDataToSend.append('email', formData.email);
      formDataToSend.append('phone', formData.phone);
      formDataToSend.append('description', formData.description);

      files.forEach((file) => {
        formDataToSend.append('files', file);
      });

      console.log('Submitting request to API...');
      const response: CreateRequestResponse = await api.createRequest(formDataToSend);
      console.log('API Response:', response);

      // Store response in sessionStorage for confirmation page
      sessionStorage.setItem('confirmationData', JSON.stringify(response));
      console.log('Stored in sessionStorage, redirecting...');
      router.push('/customer/confirmation');
    } catch (error) {
      if (error instanceof ApiError) {
        setSubmitError(error.message || 'Failed to create request. Please try again.');
        if (error.data && typeof error.data === 'object' && 'issues' in error.data) {
          // Handle Zod validation errors from backend
          const issues = (error.data as { issues: Array<{ path: string[]; message: string }> }).issues;
          const fieldErrors: FormErrors = {};
          issues.forEach((issue) => {
            const field = issue.path[0];
            if (field && field !== 'files') {
              fieldErrors[field as keyof FormErrors] = issue.message;
            }
          });
          setErrors((prev) => ({ ...prev, ...fieldErrors }));
        }
      } else {
        setSubmitError('An unexpected error occurred. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Skeleton loading state
  if (isLoading) {
    return (
      <main className="container min-h-screen flex items-center justify-center py-12">
        <Card className="w-full max-w-2xl">
          <CardContent className="py-8">
            <CardHeader className="text-center mb-8">
              <Skeleton variant="text" width="50%" height="2.5rem" className="mx-auto" />
              <Skeleton variant="text" width="70%" height="1rem" className="mx-auto mt-2" />
            </CardHeader>
            <SkeletonForm fields={5} className="space-y-5" />
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main className="container min-h-screen flex items-center justify-center py-12">
      <Card className="w-full max-w-2xl">
        <CardContent className="py-8">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-[var(--color-text)]">New Rental Request</h1>
            <p className="text-[var(--color-text-muted)] mt-2">Fill in the details below to request equipment rental</p>
          </div>

          {submitError && (
            <Alert variant="error" className="mb-6" title="Error">
              {submitError}
            </Alert>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="space-y-5">
              <Input
                label="Full Name"
                name="name"
                type="text"
                value={formData.name}
                onChange={handleInputChange}
                error={errors.name}
                placeholder="John Doe"
                required
                autoComplete="name"
                disabled={isSubmitting}
                testId="customer-name-input"
              />

              <Input
                label="Email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleInputChange}
                error={errors.email}
                placeholder="john@example.com"
                required
                autoComplete="email"
                disabled={isSubmitting}
                testId="customer-email-input"
              />

              <Input
                label="Phone"
                name="phone"
                type="tel"
                value={formData.phone}
                onChange={handleInputChange}
                error={errors.phone}
                placeholder="(11) 99999-9999"
                required
                autoComplete="tel"
                disabled={isSubmitting}
                testId="customer-phone-input"
              />

              <Textarea
                label="Description"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                error={errors.description}
                placeholder="Describe the equipment you need, rental period, and any other details..."
                required
                rows={4}
                disabled={isSubmitting}
                testId="customer-description-input"
              />

              <div>
                <label className="block text-sm font-medium text-[var(--color-text-muted)] mb-1">
                  Attachments (optional)
                </label>
                <FileUpload
                  files={files}
                  onFilesChange={handleFilesChange}
                  disabled={isSubmitting}
                  testId="customer-file-upload"
                />
                {errors.files && (
                  <Alert variant="error" className="mt-2" title="File Errors">
                    <ul className="list-disc list-inside space-y-1 text-sm">
                      {Array.isArray(errors.files)
                        ? errors.files.map((err, i) => <li key={i}>{err}</li>)
                        : <li>{errors.files}</li>}
                    </ul>
                  </Alert>
                )}
              </div>

              <div className="pt-4">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full"
                  isLoading={isSubmitting}
                  disabled={isSubmitting}
                  testId="customer-submit-button"
                >
                  {isSubmitting ? 'Submitting...' : 'Submit Request'}
                </Button>
              </div>
            </div>
          </form>

          <p className="mt-6 text-center text-sm text-[var(--color-text-muted)]">
            <a href="/" className="text-[var(--color-primary)] hover:underline">
              ← Back to home
            </a>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}