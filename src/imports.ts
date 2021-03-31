import * as K from "kwyjibo"
import * as Moment from "moment"
import * as TC from "tom-collins"
import * as UUID from "uuid"
import * as MailHelper from "../common_ts/mailHelper"
import { UsersMiddleware } from "../common_ts/usersHelper"
import { FormularioAguaSur } from "../models/formularioAguaSur"
import { MailTemplatesGenerico } from "../models/mailTemplatesGenerico"
import { Recaptcha } from "../models/recaptcha"
import { TipoEmailEnum } from "../models/tipoEmailEnum"
import FormularioAguaSurRepository from "../repositories/formularioAguaSurRepository"
import MailTemplatesGenericoRepository from "../repositories/mailTemplatesGenericoRepository"
import RecaptchaHandler from "../repositories/recaptchaHandler"

@K.Controller("/formularioAguaSur")
@K.DocController("Formulario de contacto para Sistema Agua Sur")
@K.Middleware(UsersMiddleware.createIdentityManager())
class FormularioContacto {

    @K.Post()
    async create(context: K.Context, @K.FromBody() data: any) {
        const repository = new FormularioAguaSurRepository()
        try {
            await repository.beginTransaction()
            await this.captchaValidator(context, data)
            const internalUserEmails = (await repository.getInternalMails()).join("; ")

            const form = TC.parse(FormularioAguaSur, data)
            form.Id = UUID.v4()
            form.FechaCreacion = Moment().utcOffset(-3).toDate()

            await repository.insert(form)
            await this.sendNotifications(form, internalUserEmails)
            await repository.commitTransaction()

            return { status: "OK" }
        } catch (err) {
            console.log(err)
            await repository.rollbackTransaction()
            throw new K.BadRequest(err.message)
        }
    }

    private getExternalEmailBody(formData: any, body?: string) {
        return (`Recibimos tu mensaje con los siguientes datos:<br /><br />
            - Nombre y Apellido: ${formData.Nombre}<br />
            - E-mail: ${formData.Email}<br />
            - Teléfono y/o Celular: ${formData.Telefono}<br />
            - Dirección y Localidad del reclamo: ${formData.Lugar}<br />
            - Consulta / reclamo: ${formData.Detalle}<br />`
        )
    }

    private getInternalEmailBody(formData: any, body?: string) {
        return (`Recibiste un nuevo mensaje del sitio web con los siguientes datos:<br /><br />
            - Nombre y Apellido: ${formData.Nombre}<br />
            - E-mail: ${formData.Email}<br />
            - Teléfono y/o Celular: ${formData.Telefono}<br />
            - Dirección y Localidad del reclamo: ${formData.Lugar}<br />
            - Consulta / reclamo: ${formData.Detalle}<br />`
        )
    }

    private async sendNotifications(formData: any, internalEmails: string) {
        const repository = new MailTemplatesGenericoRepository()

        const internalTemplate = await repository.getById(TipoEmailEnum.formularioAguaSur_interno)
        const internalMailBody = this.getInternalEmailBody(formData)
        await this.sendEmail(internalEmails, internalMailBody, internalTemplate)

        const externalTemplate = await repository.getById(TipoEmailEnum.formularioAguaSur_externo)
        const externalMailBody = this.getExternalEmailBody(formData)
        await this.sendEmail(formData.Email, externalMailBody, externalTemplate)
    }

    private async sendEmail(to: string, body: string, template: MailTemplatesGenerico) {
        const data: MailHelper.MailOptions = {
            from: `${template.FromName} <${template.FromMail}>`,
            to: to,
            subject: template.Subject,
            text: body,
            html: body
        }
        return MailHelper.sendMail(data)
    }

    private async captchaValidator(context: K.Context, data: any) {
        const infoCaptcha = TC.parse(Recaptcha, data)
        infoCaptcha.GResponse = data.grecaptcha
        infoCaptcha.Ip = context.request.ip
        const valid = await this.validCaptchaInvisible(infoCaptcha)

        if (!valid) {
            throw new K.BadRequest("Captcha Invalido")
        }
    }

    private async validCaptchaInvisible(infoCaptcha: Recaptcha) {
        const rec = new RecaptchaHandler()
        const body = await rec.captchaInvisible(infoCaptcha)
        const bodyJSON = JSON.parse(body)

        return bodyJSON.success && bodyJSON.success === true ? true : false
    }

}