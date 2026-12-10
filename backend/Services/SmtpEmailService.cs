using System.Net;
using System.Net.Mail;
using System.Text;

namespace backend.Services;

public class SmtpEmailService(
    IConfiguration configuration,
    ILogger<SmtpEmailService> logger) : IEmailService
{
    public async Task SendRegistrationOtpEmailAsync(
        string toEmail,
        string fullName,
        string otp)
    {
        var smtpHost = configuration["EmailSettings:SmtpHost"];
        if (string.IsNullOrWhiteSpace(smtpHost))
            smtpHost = "smtp.gmail.com";

        var smtpPort = configuration.GetValue<int?>("EmailSettings:SmtpPort") ?? 587;
        var senderName = configuration["EmailSettings:SenderName"];
        if (string.IsNullOrWhiteSpace(senderName))
            senderName = "TFood";

        var senderEmail = configuration["EmailSettings:SenderEmail"]?.Trim();
        var rawPassword = configuration["EmailSettings:AppPassword"] ?? string.Empty;
        var appPassword = rawPassword.Replace(" ", string.Empty).Trim();

        if (string.IsNullOrWhiteSpace(senderEmail) || string.IsNullOrWhiteSpace(appPassword))
        {
            throw new InvalidOperationException(
                "Chưa cấu hình EmailSettings (SenderEmail / AppPassword) trong backend/appsettings.Local.json.");
        }

        var safeName = WebUtility.HtmlEncode(fullName);
        var safeOtp = WebUtility.HtmlEncode(otp);

        var body = $@"
<div style=""font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #eee; border-radius: 10px;"">
  <h2 style=""color: #e67e22; margin-top: 0;"">Xác thực đăng ký tài khoản TFood</h2>
  <p>Xin chào <strong>{safeName}</strong>,</p>
  <p>Mã xác thực OTP của bạn để hoàn tất đăng ký tài khoản tại TFood là:</p>
  <div style=""margin: 20px 0; padding: 14px; background: #fff7ed; border: 1px dashed #e67e22; border-radius: 8px; text-align: center;"">
    <span style=""font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #d35400;"">{safeOtp}</span>
  </div>
  <p>Mã OTP có hiệu lực trong vòng <strong>5 phút</strong>. Vui lòng không chia sẻ mã này cho bất kỳ ai.</p>
  <p style=""color: #777; font-size: 13px; margin-bottom: 0;"">Nếu bạn không thực hiện yêu cầu đăng ký này, bạn có thể bỏ qua email này.</p>
</div>";

        using var message = new MailMessage
        {
            From = new MailAddress(senderEmail, senderName, Encoding.UTF8),
            Subject = "Mã OTP xác thực đăng ký tài khoản TFood",
            SubjectEncoding = Encoding.UTF8,
            Body = body,
            BodyEncoding = Encoding.UTF8,
            IsBodyHtml = true
        };
        message.To.Add(new MailAddress(toEmail));

        using var client = new SmtpClient(smtpHost, smtpPort)
        {
            EnableSsl = true,
            UseDefaultCredentials = false,
            Credentials = new NetworkCredential(senderEmail, appPassword),
            DeliveryMethod = SmtpDeliveryMethod.Network,
            Timeout = 15000
        };

        try
        {
            await client.SendMailAsync(message);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Failed to send registration OTP email to {Email}", toEmail);
            throw;
        }
    }
}
