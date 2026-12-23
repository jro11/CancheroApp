package com.courtbooking;

import org.springframework.boot.SpringApplication;

public class TestDobleParedApplication {

	public static void main(String[] args) {
		SpringApplication.from(DobleParedApplication::main)
				.with(TestcontainersConfiguration.class)
				.withAdditionalProfiles("dev")
				.run(args);
	}

}
