import mailgen from "mailgen"
import nodemailer from "nodemailer"

const sendEmail =async (options)=>{
    const mailgenerator=new mailgen({
        theme: "default",
        product:{
            name: "Task Manager",
            link: "https://taskmanagelink.com"
        }
    })
    const emailtextual=mailgenerator.generatePlaintext(options.mailgenContent)

    const emailHtml=mailgenerator.generate(options.mailgenContent)

    const transporter=nodemailer.createTransport({
        host: process.env.MAILTRAP_SMTP_HOST,
        port: process.env.MAILTRAP_SMTP_PORT,
        auth:{
            user: process.env.MAILTRAP_SMTP_USER,
            pass: process.env.MAILTRAP_SMTP_PASS
        }
    })

    const mail={
        from: "mail.taskmanager@example.com",
        to: options.email,
        subject: options.subject,
        text: emailtextual,
        html: emailHtml
    }
    try{
        await transporter.sendMail(mail)
    }catch(error){
        console.error("Email service failed siliently,Make sure that you have provided your MAILTRAP credentials in the .env file")
        console.error("Error:",error)
    }

}

const emailverificationmailgenContent=(username,verificationUrl)=>{
    return {
        body:{
            name: username,
            intro: "Welcome to our App! we're excited to have you on board.",
            action:{
                instructions:"To Verify your email please click on the following button",
                button:{
                    color: "#13c622",
                    text: "Verify youe email",
                    link: verificationUrl
                }
            },
            outro: "Need Help, or have questions? Just reply to this email, we'd love to help"
        }
    }
}

const forgotPasswordmailgenContent=(username,passwordreseturl)=>{
    return {
        body:{
            name: username,
            intro: "We got a request to reset the password of your account",
            action:{
                instructions:"To reet your password click on the following button or link",
                button:{
                    color: "#22BC66",
                    text: "Reset Password",
                    link: passwordreseturl,
                }
            },
            outro: "Need Help, or have questions? Just reply to this email, we'd love to help"
        }
    }
}

export{
    forgotPasswordmailgenContent,
    emailverificationmailgenContent, sendEmail
}

