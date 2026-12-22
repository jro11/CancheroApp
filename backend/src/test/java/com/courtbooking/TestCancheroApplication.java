package com.courtbooking;

import org.springframework.boot.SpringApplication;

public class TestCancheroApplication {

	public static void main(String[] args) {
		SpringApplication.from(CancheroApplication::main)
				.with(TestcontainersConfiguration.class)
				.withAdditionalProfiles("dev")
				.run(args);
	}

}
