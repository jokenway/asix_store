package com.Platinum.Asixstore;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = "spring.datasource.url=${TEST_DB_URL:jdbc:h2:mem:test-${random.uuid};DB_CLOSE_DELAY=-1}")
class AsixStoreApplicationTests {

	@Test
	void contextLoads() {
	}

}
