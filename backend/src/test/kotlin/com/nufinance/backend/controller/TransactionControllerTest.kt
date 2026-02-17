package com.nufinance.backend.controller

import com.fasterxml.jackson.databind.ObjectMapper
import com.nufinance.backend.dto.TransactionRequest
import com.nufinance.backend.model.TransactionType
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.http.MediaType
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.get
import org.springframework.test.web.servlet.post
import java.math.BigDecimal
import java.time.LocalDate

@SpringBootTest
@AutoConfigureMockMvc
class TransactionControllerTest {

    @Autowired
    lateinit var mockMvc: MockMvc

    @Autowired
    lateinit var objectMapper: ObjectMapper

    @Test
    fun `should create transactions and return summary`() {
        val requests = listOf(
            TransactionRequest(
                date = LocalDate.now(),
                description = "Salary",
                amount = BigDecimal("5000.00"),
                category = "Salary",
                type = TransactionType.INPUT,
                source = "Nubank"
            ),
            TransactionRequest(
                date = LocalDate.now(),
                description = "Supermarket",
                amount = BigDecimal("200.00"),
                category = "Food",
                type = TransactionType.OUTPUT,
                source = "Nubank"
            )
        )

        mockMvc.post("/transactions") {
            contentType = MediaType.APPLICATION_JSON
            content = objectMapper.writeValueAsString(requests)
        }.andExpect {
            status { isOk() }
            jsonPath("$[0].description") { value("Salary") }
            jsonPath("$[1].description") { value("Supermarket") }
        }

        mockMvc.get("/transactions/summary")
            .andExpect {
                status { isOk() }
                jsonPath("$.totalInput") { value(5000.0) }
                jsonPath("$.totalOutput") { value(200.0) }
                jsonPath("$.totalByCategory.Food") { value(200.0) }
            }

        mockMvc.get("/transactions") {
            param("category", "Food")
        }.andExpect {
            status { isOk() }
            jsonPath("$.length()") { value(1) }
            jsonPath("$[0].category") { value("Food") }
        }
    }
}
