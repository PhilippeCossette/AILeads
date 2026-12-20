import type { Request, Response } from 'express'
import type {
  AlertPhoneInput,
  PhoneNumberResponse,
  ProvisionPhoneNumberInput,
  VerifyAlertPhoneInput,
  VoicemailGreetingInput,
} from '../contracts/phone-number.js'
import { currentOrg } from '../middleware/require-org.js'
import * as alertPhoneService from '../services/alert-phone.service.js'
import * as phoneNumberService from '../services/phone-number.service.js'

type Params = Record<string, string>

export async function getPhoneNumber(
  req: Request,
  res: Response<PhoneNumberResponse>,
) {
  res.json(await phoneNumberService.getPhoneNumberSettings(currentOrg(req).id))
}

export async function provisionPhoneNumber(
  req: Request<Params, PhoneNumberResponse, ProvisionPhoneNumberInput>,
  res: Response<PhoneNumberResponse>,
) {
  res
    .status(201)
    .json(
      await phoneNumberService.provisionPhoneNumber(
        currentOrg(req).id,
        req.body.areaCode,
      ),
    )
}

export async function requestAlertPhoneCode(
  req: Request<Params, unknown, AlertPhoneInput>,
  res: Response,
) {
  await alertPhoneService.requestAlertPhoneCode(
    currentOrg(req).id,
    req.body.phone,
  )
  res.sendStatus(204)
}

export async function verifyAlertPhone(
  req: Request<Params, PhoneNumberResponse, VerifyAlertPhoneInput>,
  res: Response<PhoneNumberResponse>,
) {
  res.json(
    await alertPhoneService.verifyAlertPhoneCode(
      currentOrg(req).id,
      req.body.code,
    ),
  )
}

export async function updateVoicemailGreeting(
  req: Request<Params, PhoneNumberResponse, VoicemailGreetingInput>,
  res: Response<PhoneNumberResponse>,
) {
  res.json(
    await phoneNumberService.setVoicemailGreeting(
      currentOrg(req).id,
      req.body.greeting,
    ),
  )
}
