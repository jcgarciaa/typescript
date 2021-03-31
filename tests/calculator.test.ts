import { Calculator } from "../src/calculator"
import { expect } from "chai"

describe("aritmetic operations", () => {
    const a = 2
    const b = 1

    it("addition", () => {
        expect(Calculator.add(a, b)).to.equal(3)
    })

    it("substraction", () => {
        expect(Calculator.substract(a, b)).to.equal(1)
    })

    it("multiplication", () => {
        expect(Calculator.multiply(a, b)).to.equal(2)
    })

    it("division", () => {
        expect(Calculator.divide(a, b)).to.equal(2)
    })

})