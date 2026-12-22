package archfixtures.demo.internal;

import org.springframework.beans.factory.annotation.Autowired;

class InjectsAField {

    @Autowired
    Runnable task;
}
