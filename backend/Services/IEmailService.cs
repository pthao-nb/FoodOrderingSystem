namespace backend.Services;

public interface IEmailService
{
    Task SendRegistrationOtpEmailAsync(string toEmail, string fullName, string otp);
}
